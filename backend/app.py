"""
DCF77 Simulator — Flask Backend
================================
Broadcasts DCF77 data in real time via Server-Sent Events (SSE).
The client connects once and receives updates every ~50ms.

Start:
    pip install flask flask-cors ntplib
    python app.py
"""

from flask import Flask, Response, jsonify
from flask_cors import CORS
from datetime import datetime, timezone, timedelta
import json, time, math

import threading

_ntp_offset = 0.0   # seconds: local_time + offset = NTP time
_ntp_lock   = threading.Lock()

try:
    import ntplib
    _ntp = ntplib.NTPClient()

    def _sync_ntp():
        global _ntp_offset
        try:
            r = _ntp.request("pool.ntp.org", version=3)
            with _ntp_lock:
                _ntp_offset = r.offset
        except Exception:
            pass
        threading.Timer(60.0, _sync_ntp).start()

    _sync_ntp()
    NTP_OK = True
except Exception:
    NTP_OK = False

app = Flask(__name__)
CORS(app)

# ---------------------------------------------------------------------------
# DCF77 logic
# ---------------------------------------------------------------------------

def is_dst(dt: datetime) -> bool:
    """European summer time — last Sunday in March → last Sunday in October."""
    import calendar
    y = dt.year
    def last_sun(month):
        _, days = calendar.monthrange(y, month)
        d = datetime(y, month, days, 1, 0, 0, tzinfo=timezone.utc)
        while d.weekday() != 6:
            d -= timedelta(days=1)
        return d
    return last_sun(3) <= dt.replace(tzinfo=timezone.utc) < last_sun(10)


def calc_bits(dt: datetime) -> list[int]:
    """Encodes datetime into 59 DCF77 bits (BCD + parity)."""
    b = [0] * 59
    b[20] = 1  # start of data
    dst = is_dst(dt)
    b[17] = 1 if dst else 0
    b[18] = 0 if dst else 1

    off = 2 if dst else 1
    cet = dt + timedelta(hours=off)

    def enc(val, start, length):
        for i in range(length):
            b[start + i] = (val >> i) & 1

    enc(cet.minute,           21, 7)
    enc(cet.hour,             29, 6)
    enc(cet.day,              36, 6)
    enc(cet.isoweekday(),     42, 3)
    enc(cet.month,            45, 5)
    enc(cet.year % 100,       50, 8)

    # Parity bits
    def parity(start, end):
        p = 0
        for i in range(start, end):
            p ^= b[i]
        return p

    b[28] = parity(21, 28)
    b[35] = parity(29, 35)
    b[58] = parity(36, 58)

    return b


def get_utc() -> datetime:
    with _ntp_lock:
        offset = _ntp_offset
    return datetime.now(timezone.utc) + timedelta(seconds=offset)


def build_payload() -> dict:
    now    = get_utc()
    sec    = now.second
    ms     = now.microsecond // 1000
    dst    = is_dst(now)
    off    = 2 if dst else 1
    cet    = now + timedelta(hours=off)
    sof    = now + timedelta(hours=off + 1)
    bits   = calc_bits(now)
    cur    = sec % 59
    bit    = bits[cur]
    pulse  = 100 if bit == 0 else 200
    in_p   = ms < pulse

    # Parity
    p_min = 0
    for i in range(21, 28):
        p_min ^= bits[i]
    par_ok = bits[28] == p_min

    dow_bg = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    mo_bg  = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
               "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

    # Oscilloscope points (200 points, 1 second)
    osc = []
    pulse_end = 0.1 if bit == 0 else 0.2
    for i in range(200):
        t  = i / 200
        a  = 0.15 if t < pulse_end else 1.0
        y  = a * math.sin(2 * math.pi * 10 * t)
        osc.append(round(y, 4))

    return {
        "utc":        now.strftime("%H:%M:%S"),
        "sofia":      sof.strftime("%H:%M:%S"),
        "sofia_zone": "EEST (UTC+3)" if dst else "EET (UTC+2)",
        "cet":        cet.strftime("%H:%M:%S"),
        "cet_zone":   "CEST (UTC+2)" if dst else "CET (UTC+1)",
        "date":       f"{cet.day:02d}.{cet.month:02d}.{cet.year}",
        "dow":        dow_bg[cet.isoweekday()],
        "month_bg":   mo_bg[cet.month],
        "bits":       bits,
        "cur_bit":    cur,
        "bit_val":    bit,
        "sec":        sec,
        "ms":         ms,
        "in_pulse":   in_p,
        "pulse_ms":   pulse,
        "dst":        dst,
        "ntp_ok":     NTP_OK,
        "decoded": {
            "min":    cet.minute,
            "hr":     cet.hour,
            "day":    cet.day,
            "dow":    dow_bg[cet.isoweekday()],
            "month":  mo_bg[cet.month],
            "year":   cet.year,
            "dst":    dst,
            "par_ok": par_ok,
            "par_bit": bits[28],
        },
        "osc": osc,
    }

# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.route("/api/stream")
def stream():
    """SSE endpoint — client subscribes and receives data at ~50ms intervals."""
    def generate():
        while True:
            try:
                payload = build_payload()
                yield f"data: {json.dumps(payload)}\n\n"
                time.sleep(0.05)
            except GeneratorExit:
                break
            except Exception as e:
                yield f"data: {json.dumps({'error': str(e)})}\n\n"
                time.sleep(1)

    return Response(
        generate(),
        mimetype="text/event-stream",
        headers={
            "Cache-Control":   "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@app.route("/api/status")
def status():
    return jsonify({"ntp": NTP_OK, "version": "1.0.0"})


if __name__ == "__main__":
    print(f"\n  DCF77 Backend — Flask SSE")
    print(f"  NTP: {'active' if NTP_OK else 'unavailable (system time)'}")
    print(f"  http://localhost:5000\n")
    app.run(debug=False, threaded=True, port=5000)
