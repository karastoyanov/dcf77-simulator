"""
Experiment B — DCF77 simulated channel (figures styled to match Figs. 1-4
already embedded in the article).
"""

from __future__ import annotations
import datetime as dt
from dataclasses import dataclass

import matplotlib as mpl
import matplotlib.pyplot as plt
import numpy as np
from scipy.signal import welch

# ---------------------------------------------------------------------------
# House style — matches the existing four figures in the document
# ---------------------------------------------------------------------------
PRIMARY   = '#4878CF'   # cornflower blue — main trace / "0" pulses
SECONDARY = '#EE854A'   # orange — envelope / "1" pulses
ACCENT    = '#D9534F'   # red — thresholds, dead zone outlines
IDEAL     = '#6ACC64'   # soft green — ideal/reference overlays
THEORY    = '#666666'   # grey dashed — theoretical reference
HIGHLIGHT = '#F8D7D7'   # light pink fill — reduced-amplitude region
GRIDGREY  = '#dddddd'

mpl.rcParams.update({
    'font.family':       'DejaVu Sans',
    'font.size':         10,
    'axes.titlesize':    11,
    'axes.labelsize':    10,
    'axes.edgecolor':    '#444444',
    'axes.grid':         True,
    'grid.color':        GRIDGREY,
    'grid.linestyle':    '--',
    'grid.linewidth':    0.6,
    'grid.alpha':        0.8,
    'legend.framealpha': 0.85,
    'legend.fancybox':   True,
    'figure.dpi':        110,
    'savefig.dpi':       300,
    'savefig.bbox':      'tight',
})

# ---------------------------------------------------------------------------
# Channel / waveform parameters (unchanged from previous version)
# ---------------------------------------------------------------------------
FS              = 1_000
DIP_DEPTH       = 0.15
ZERO_MS, ONE_MS = 100, 200
PROP_DELAY_MS   = 5.0
GROUP_DELAY_MS  = 2.0
NOMINAL_CNR_DB  = 35.0
RNG             = np.random.default_rng(20260523)


def _bcd(value, n_bits):
    tens, ones = divmod(value, 10)
    bits = [(ones >> i) & 1 for i in range(4)]
    bits += [(tens >> i) & 1 for i in range(n_bits - 4)]
    return bits[:n_bits]


def build_telegram(t):
    bits = [0] * 59
    for i in range(15):
        bits[i] = int(RNG.integers(0, 2))
    bits[17], bits[18] = 0, 1
    bits[20] = 1
    bits[21:28] = _bcd(t.minute, 7)
    bits[28]    = sum(bits[21:28]) % 2
    bits[29:35] = _bcd(t.hour, 6)
    bits[35]    = sum(bits[29:35]) % 2
    bits[36:42] = _bcd(t.day, 6)
    bits[42:45] = [(t.isoweekday() >> i) & 1 for i in range(3)]
    bits[45:50] = _bcd(t.month, 5)
    bits[50:58] = _bcd(t.year % 100, 8)
    bits[58]    = sum(bits[36:58]) % 2
    return bits


@dataclass
class ChannelConfig:
    prop_delay_ms:  float = PROP_DELAY_MS
    group_delay_ms: float = GROUP_DELAY_MS
    cnr_db:         float = NOMINAL_CNR_DB
    diurnal_drift:  bool  = False


def synthesise_minute(bits):
    env = np.ones(60 * FS, dtype=np.float32)
    for sec, b in enumerate(bits):
        width_ms = ONE_MS if b == 1 else ZERO_MS
        start = sec * FS
        env[start : start + int(width_ms / 1000 * FS)] = DIP_DEPTH
    return env


def apply_channel(env, cfg, minute_idx=0, total_minutes=1):
    total_delay_ms = cfg.prop_delay_ms + cfg.group_delay_ms
    if cfg.diurnal_drift:
        frac = max(0.0, (minute_idx - total_minutes / 2) / (total_minutes / 2))
        total_delay_ms += 3.0 * frac
    shift = int(round(total_delay_ms / 1000 * FS))
    delayed = np.roll(env, shift)
    delayed[:shift] = 1.0
    sigma = 10 ** (-cfg.cnr_db / 20)
    return (delayed + RNG.normal(0.0, sigma, delayed.shape)).astype(np.float32)


def decode_pulses(signal, threshold=0.55):
    below = signal < threshold
    edges = np.diff(below.astype(np.int8))
    starts = np.where(edges == 1)[0] + 1
    ends   = np.where(edges == -1)[0] + 1
    if ends.size and starts.size and ends[0] < starts[0]:
        ends = ends[1:]
    n = min(starts.size, ends.size)
    widths_ms = (ends[:n] - starts[:n]) * 1000.0 / FS
    return widths_ms, starts[:n]


def classify(widths_ms):
    out = np.full(widths_ms.shape, -1, dtype=np.int8)
    out[(widths_ms >= 60)  & (widths_ms < 150)] = 0
    out[(widths_ms >= 150) & (widths_ms < 260)] = 1
    return out


def parity_ok(bits):
    if bits.size != 59 or np.any(bits < 0):
        return False
    return (bits[21:29].sum() % 2 == 0
            and bits[29:36].sum() % 2 == 0
            and bits[36:59].sum() % 2 == 0)


# ---------------------------------------------------------------------------
# Fig. 1 — Power spectrum
# ---------------------------------------------------------------------------
def fig1_spectrum():
    bits = build_telegram(dt.datetime(2026, 5, 23, 2, 14))
    env  = synthesise_minute(bits)
    rx   = apply_channel(env, ChannelConfig())

    f, pxx = welch(rx - rx.mean(), fs=FS, nperseg=4096, return_onesided=True)
    f_khz  = 77.5 + (f - f.mean()) / 1000
    pxx_db = 10 * np.log10(pxx + 1e-12)

    fig, ax = plt.subplots(figsize=(11, 4.2))
    ax.plot(f_khz, pxx_db, color=PRIMARY, lw=1.0, label='Synthesised PSD')
    ax.axvline(77.500, color=ACCENT, ls=':', lw=1.0, label='77.500 kHz carrier')
    ax.axhline(pxx_db.min() + 35, color=THEORY, ls='--', lw=0.8,
               label='Noise floor + 35 dB')
    ax.set_xlim(77.5 - 0.02, 77.5 + 0.02)
    ax.set_xlabel('Frequency (kHz)')
    ax.set_ylabel('PSD (dB)')
    ax.set_title('Fig. 1 — Synthesised DCF77 Channel: Power Spectrum\n'
                 f'CNR = {NOMINAL_CNR_DB:.0f} dB, AWGN channel, baseband model rendered at 77.5 kHz')
    ax.legend(loc='lower center', ncol=3)
    plt.savefig('fig1_spectrum.png')
    plt.close(fig)


# ---------------------------------------------------------------------------
# Fig. 2 — Bit-timing histogram (two-panel, mirrors Fig. 2's side-by-side)
# ---------------------------------------------------------------------------
def fig2_bit_timing():
    cfg = ChannelConfig()
    all_widths = []
    start = dt.datetime(2026, 5, 23, 2, 0)
    for m in range(60):
        t    = start + dt.timedelta(minutes=m)
        rx   = apply_channel(synthesise_minute(build_telegram(t)), cfg, m, 60)
        widths_ms, _ = decode_pulses(rx)
        all_widths.extend(w for w in widths_ms if 50 <= w <= 300)
    arr   = np.array(all_widths)
    zeros = arr[(arr >= 60)  & (arr < 150)]
    ones  = arr[(arr >= 150) & (arr < 260)]

    fig, (ax0, ax1) = plt.subplots(1, 2, figsize=(11, 4.0), sharey=True)
    fig.suptitle('Fig. 2 — Bit-Timing Distribution: Simulated Channel, 1 h Run',
                 y=1.00)

    ax0.hist(zeros, bins=np.arange(60, 150, 2),
             color=PRIMARY, edgecolor='white', linewidth=0.4)
    ax0.axvline(100, color=ACCENT, ls='--', lw=1.0, label='nominal 100 ms')
    ax0.axvspan(90, 110, color=HIGHLIGHT, alpha=0.55, label='±10 ms tolerance')
    ax0.set_title(f"Bit '0' — μ = {zeros.mean():.1f} ms, σ = {zeros.std():.1f} ms (n = {zeros.size})")
    ax0.set_xlabel('Pulse width (ms)')
    ax0.set_ylabel('Count')
    ax0.legend(loc='upper left')

    ax1.hist(ones, bins=np.arange(150, 260, 2),
             color=SECONDARY, edgecolor='white', linewidth=0.4)
    ax1.axvline(200, color=ACCENT, ls='--', lw=1.0, label='nominal 200 ms')
    ax1.axvspan(190, 210, color=HIGHLIGHT, alpha=0.55, label='±10 ms tolerance')
    ax1.set_title(f"Bit '1' — μ = {ones.mean():.1f} ms, σ = {ones.std():.1f} ms (n = {ones.size})")
    ax1.set_xlabel('Pulse width (ms)')
    ax1.legend(loc='upper left')

    plt.savefig('fig2_bit_timing.png')
    plt.close(fig)


# ---------------------------------------------------------------------------
# Fig. 3 — Phase drift, three-panel like the original Fig. 3
# ---------------------------------------------------------------------------
def fig3_phase_drift():
    cfg = ChannelConfig(diurnal_drift=True)
    offsets_ms, sec_index = [], []
    start = dt.datetime(2026, 5, 23, 2, 0)
    for m in range(60):
        rx = apply_channel(synthesise_minute(build_telegram(start + dt.timedelta(minutes=m))),
                           cfg, m, 60)
        _, starts = decode_pulses(rx)
        for sec, samp in enumerate(starts[:59]):
            offsets_ms.append((samp - sec * FS) * 1000 / FS)
            sec_index.append(m + sec / 60.0)

    offs   = np.array(offsets_ms)
    tmin   = np.array(sec_index)
    smooth = np.convolve(offs, np.ones(60) / 60, mode='same')

    fig, axes = plt.subplots(3, 1, figsize=(11, 8.4),
                             gridspec_kw={'height_ratios': [2, 1.4, 1.4]})
    fig.suptitle('Fig. 3 — Second-Marker Phase Drift vs Reference Clock\n'
                 f'1 h simulation, σ = {offs.std():.2f} ms, mean = {offs.mean():.2f} ms,'
                 ' diurnal drift injected from minute 30',
                 y=0.995)

    # (a) full trace
    axes[0].plot(tmin, offs, '.', ms=1.6, alpha=0.35, color=PRIMARY,
                 label='per-second offset')
    axes[0].plot(tmin, smooth, color=SECONDARY, lw=1.4, label='60-s moving mean')
    axes[0].axhline(offs.mean(), color=ACCENT, ls='--', lw=0.8,
                    label=f'overall mean ({offs.mean():.1f} ms)')
    axes[0].set_xlabel('Time (min)')
    axes[0].set_ylabel('Offset (ms)')
    axes[0].set_title('(a) Per-second offset across one hour')
    axes[0].legend(loc='upper left')

    # (b) histogram
    axes[1].hist(offs, bins=40, color=PRIMARY, edgecolor='white', linewidth=0.4)
    axes[1].axvline(offs.mean(), color=ACCENT, ls='--', lw=1.0,
                    label=f'μ = {offs.mean():.1f} ms')
    axes[1].set_xlabel('Offset (ms)')
    axes[1].set_ylabel('Count')
    axes[1].set_title('(b) Distribution of offsets')
    axes[1].legend()

    # (c) drift trend (smoothed only)
    axes[2].plot(tmin, smooth - smooth[0], color=SECONDARY, lw=1.4,
                 label='smoothed drift')
    axes[2].axhline(0, color=THEORY, ls=':', lw=0.8)
    axes[2].set_xlabel('Time (min)')
    axes[2].set_ylabel('Drift (ms)')
    axes[2].set_title('(c) Cumulative drift relative to t = 0')
    axes[2].legend()

    plt.savefig('fig3_phase_drift.png')
    plt.close(fig)


# ---------------------------------------------------------------------------
# Fig. 4 — BER / minute-success / TTFL vs CNR, with theoretical reference
# ---------------------------------------------------------------------------
def fig4_snr_sweep():
    cnr_grid = np.arange(-5, 36, 2)
    bers, mins, ttfl = [], [], []
    start = dt.datetime(2026, 5, 23, 2, 0)

    for cnr in cnr_grid:
        cfg = ChannelConfig(cnr_db=float(cnr))
        bit_err = bit_tot = min_ok = 0
        first_lock = None
        for m in range(60):
            true = build_telegram(start + dt.timedelta(minutes=m))
            rx = apply_channel(synthesise_minute(true), cfg, m, 60)
            widths_ms, _ = decode_pulses(rx)
            decoded = classify(widths_ms[:59])
            if decoded.size < 59:
                decoded = np.pad(decoded, (0, 59 - decoded.size), constant_values=-1)
            bit_err += sum(1 for a, b in zip(decoded, true) if a != b and a != -1)
            bit_tot += 59
            if parity_ok(decoded) and np.array_equal(decoded, true):
                min_ok += 1
                if first_lock is None:
                    first_lock = m
        bers.append(max(bit_err / bit_tot, 1e-6))
        mins.append(min_ok / 60.0 * 100)
        ttfl.append(first_lock if first_lock is not None else 60)

    # Theoretical BPSK BER for reference (gray dashed line)
    from scipy.special import erfc
    snr_lin = 10 ** (cnr_grid / 10)
    bpsk = 0.5 * erfc(np.sqrt(snr_lin))

    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(11, 7.2), sharex=True,
                                   gridspec_kw={'height_ratios': [2, 1]})
    fig.suptitle('Fig. 4 — Decoder Performance vs CNR (Simulated Channel, AWGN)\n'
                 'Cliff region 4-12 dB shaded; theoretical BPSK shown for reference',
                 y=0.995)

    ax1.semilogy(cnr_grid, bers, 'o-', color=PRIMARY, lw=1.6, ms=5,
                 label='Pulse-width decoder BER')
    ax1.semilogy(cnr_grid, bpsk, '--', color=THEORY, lw=1.0,
                 label='Theoretical BPSK BER')
    ax1b = ax1.twinx()
    ax1b.plot(cnr_grid, mins, 's-', color=SECONDARY, lw=1.4, ms=5,
              label='Minute-success rate')
    ax1.axvspan(4, 12, color=HIGHLIGHT, alpha=0.55, zorder=0,
                label='Decoder cliff (+4 to +12 dB)')
    ax1.set_ylabel('Bit Error Rate (log)')
    ax1b.set_ylabel('Minute success (%)')
    ax1.grid(True, which='both', linestyle='--', color=GRIDGREY, alpha=0.6)
    lines, labels = ax1.get_legend_handles_labels()
    lines_b, labels_b = ax1b.get_legend_handles_labels()
    ax1.legend(lines + lines_b, labels + labels_b, loc='lower left')

    ax2.plot(cnr_grid, ttfl, 'D-', color=IDEAL, lw=1.4, ms=5,
             label='Time-to-first-lock')
    ax2.axvspan(4, 12, color=HIGHLIGHT, alpha=0.55, zorder=0)
    ax2.set_xlabel('Carrier-to-noise ratio (dB)')
    ax2.set_ylabel('TTFL (min)')
    ax2.legend(loc='upper right')

    plt.savefig('fig4_snr_sweep.png')
    plt.close(fig)


if __name__ == '__main__':
    print('[1/4] spectrum   ...'); fig1_spectrum()
    print('[2/4] bit timing ...'); fig2_bit_timing()
    print('[3/4] phase drift...'); fig3_phase_drift()
    print('[4/4] SNR sweep  ...'); fig4_snr_sweep()
    print('done — 4 PNGs written.')