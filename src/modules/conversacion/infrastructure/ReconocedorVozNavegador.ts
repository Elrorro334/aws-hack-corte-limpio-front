import type { CallbacksReconocedorVoz, ReconocedorVoz } from "../application/puertos";

interface ResultadoSpeechItem {
  readonly transcript: string;
}

interface ResultadoSpeech {
  readonly isFinal: boolean;
  readonly [index: number]: ResultadoSpeechItem | undefined;
}

interface EventoResultadoSpeech {
  readonly resultIndex: number;
  readonly results: ArrayLike<ResultadoSpeech>;
}

interface EventoErrorSpeech {
  readonly error: string;
}

interface InstanciaSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((evento: EventoResultadoSpeech) => void) | null;
  onerror: ((evento: EventoErrorSpeech) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type ConstructorSpeechRecognition = new () => InstanciaSpeechRecognition;

function obtenerConstructorSpeech(): ConstructorSpeechRecognition | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: ConstructorSpeechRecognition;
    webkitSpeechRecognition?: ConstructorSpeechRecognition;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export class ReconocedorVozNavegador implements ReconocedorVoz {
  private instancia: InstanciaSpeechRecognition | null = null;

  get disponible(): boolean {
    return obtenerConstructorSpeech() !== null;
  }

  iniciar(callbacks: CallbacksReconocedorVoz): void {
    const Constructor = obtenerConstructorSpeech();
    if (!Constructor) {
      callbacks.onError("no-support");
      return;
    }

    const reconocimiento = new Constructor();
    reconocimiento.lang = "es-MX";
    reconocimiento.interimResults = true;
    reconocimiento.continuous = false;

    reconocimiento.onresult = (evento) => {
      for (let i = evento.resultIndex; i < evento.results.length; i += 1) {
        const res = evento.results[i];
        const texto = res?.[0]?.transcript ?? "";
        if (texto.length > 0) {
          callbacks.onResultado({ texto, esFinal: Boolean(res?.isFinal) });
        }
      }
    };

    reconocimiento.onerror = (evento) => {
      callbacks.onError(evento.error);
    };

    reconocimiento.onend = () => {
      this.instancia = null;
      callbacks.onFin();
    };

    this.instancia = reconocimiento;
    try {
      reconocimiento.start();
    } catch {
      this.instancia = null;
      callbacks.onError("start-error");
    }
  }

  detener(): void {
    if (!this.instancia) {
      return;
    }
    try {
      this.instancia.stop();
    } catch {
      // Ya detenido
    }
  }
}
