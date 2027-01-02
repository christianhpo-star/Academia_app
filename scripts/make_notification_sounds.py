"""Gera os sons originais das notificacoes (so biblioteca padrao). Saida: native/android-notifications/res/raw."""
import math
import struct
import wave
from pathlib import Path

RATE = 44100
OUT = Path(__file__).resolve().parents[1] / "native/android-notifications/res/raw"
LOUD, SOFT = 0.89, 0.25  # -1 dB e -12 dB


def tone(start_hz, end_hz, seconds, level):
    total, phase, samples = int(RATE * seconds), 0.0, []
    ramp = max(1, int(RATE * 0.012))
    for i in range(total):
        hz = start_hz + (end_hz - start_hz) * i / total
        phase += 2 * math.pi * hz / RATE
        envelope = min(1.0, i / ramp, (total - i) / ramp) * (1 - 0.6 * i / total)
        samples.append(level * envelope * (math.sin(phase) + 0.25 * math.sin(2 * phase)) / 1.25)
    return samples


def silence(seconds):
    return [0.0] * int(RATE * seconds)


SOUNDS = {
    "forja_rest": tone(880, 880, 0.24, LOUD) + silence(0.08) + tone(1100, 1100, 0.24, LOUD)
    + silence(0.08) + tone(1320, 1320, 0.26, LOUD),
    "forja_meal": tone(660, 660, 0.13, SOFT) + silence(0.09) + tone(660, 660, 0.13, SOFT),
    "forja_recovery": tone(440, 550, 0.6, SOFT),
    "forja_routine": tone(784, 784, 0.25, SOFT),
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, samples in SOUNDS.items():
        with wave.open(str(OUT / (name + ".wav")), "wb") as out:
            out.setnchannels(1)
            out.setsampwidth(2)
            out.setframerate(RATE)
            out.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32767)) for s in samples))
        print(f"{name}.wav {len(samples) / RATE:.2f}s pico {max(map(abs, samples)):.2f}")


if __name__ == "__main__":
    main()
