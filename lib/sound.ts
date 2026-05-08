"use client";

import {storage} from "@/hooks/use-storage";

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;

let currentVolume = 0.3

if (typeof window !== "undefined") {
    const storedVolume = storage.get("soundVolume")
    const parsedVolume = storedVolume === null ? NaN : Number(storedVolume);

    currentVolume = Number.isFinite(parsedVolume) ? parsedVolume : 0.3;
}

const volumeListeners = new Set<(volume: number) => void>();

function notifyVolumeChange() {
    for (const listener of volumeListeners) {
        listener(currentVolume);
    }
}

/** Inicializa o contexto e o controle global de volume */
function getAudioCtx(): AudioContext {
    if (!audioCtx) {
        audioCtx = new AudioContext();

        // gain global (controle de volume)
        masterGain = audioCtx.createGain();
        masterGain.gain.value = currentVolume; // volume padrao (0 a 1)

        masterGain.connect(audioCtx.destination);
    }

    return audioCtx;
}

/** Permite alterar o volume global de qualquer lugar */
export function setVolume(value: number) {
    const ctx = getAudioCtx();
    const volume = Math.max(0, Math.min(1, value));

    currentVolume = volume;

    if (masterGain) {
        // seguranca: limita entre 0 e 1
        masterGain.gain.setValueAtTime(volume, ctx.currentTime);
    }

    notifyVolumeChange();
}

/** Retorna o volume atual */
export function getVolume(): number {
    return masterGain?.gain.value ?? currentVolume;
}

export function subscribeToVolume(listener: (volume: number) => void) {
    volumeListeners.add(listener);

    return () => {
        volumeListeners.delete(listener);
    };
}

/** Play a subtle two-tone ping for new orders */
export function playNewOrderSound() {
    try {
        const ctx = getAudioCtx();

        // importante para navegadores que bloqueiam audio
        if (ctx.state === "suspended") {
            ctx.resume();
        }

        const now = ctx.currentTime;

        const playTone = (freq: number, start: number, duration: number) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = "sine";
            osc.frequency.value = freq;

            // envelope do som (nao e volume global)
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(0.15, start + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

            osc.connect(gain);

            // agora passa pelo controle global
            gain.connect(masterGain!);

            osc.start(start);
            osc.stop(start + duration);
        };

        playTone(880, now, 0.18);
        playTone(1100, now + 0.12, 0.2);
    } catch {
        // AudioContext not available or blocked
    }
}
