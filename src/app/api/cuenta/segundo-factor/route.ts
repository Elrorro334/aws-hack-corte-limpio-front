import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";
import { leerJsonConLimite, verificarAccesoBff } from "@/server/api/respuestaBff";
import {
  autenticacionReciente,
  confirmarSegundoFactor,
  desactivarSegundoFactor,
  iniciarSegundoFactor,
  obtenerSegundoFactor,
  type FalloCognito,
} from "@/server/auth/segundoFactor";

const HEADERS_SIN_CACHE = { "Cache-Control": "private, no-store" };
const MAX_CUERPO_BYTES = 1024;
const EMISOR = "Corte Limpio";
const ESQUEMA_CODIGO = z.object({ codigo: z.string().regex(/^\d{6}$/) }).strict();

const ERRORES: Record<FalloCognito, { status: number; codigo: string; mensaje: string }> = {
  reautenticar: {
    status: 403,
    codigo: "REAUTENTICACION_REQUERIDA",
    mensaje: "Por seguridad, vuelve a iniciar sesión para cambiar la verificación en dos pasos.",
  },
  codigo: { status: 400, codigo: "CODIGO_INCORRECTO", mensaje: "El código no es correcto." },
  limite: {
    status: 429,
    codigo: "LIMITE_EXCEDIDO",
    mensaje: "Demasiados intentos. Espera unos minutos.",
  },
  error: {
    status: 502,
    codigo: "ERROR_INTERNO",
    mensaje: "No fue posible consultar tu cuenta. Intenta de nuevo.",
  },
};

function responder(datos: unknown, status = 200) {
  return NextResponse.json(datos, { status, headers: HEADERS_SIN_CACHE });
}

function responderFallo(fallo: FalloCognito) {
  const { status, codigo, mensaje } = ERRORES[fallo];
  return responder({ codigo, mensaje }, status);
}

function prepararCambio(request: NextRequest) {
  if (!request.headers.get("origin")) {
    return {
      ok: false as const,
      respuesta: responder(
        { codigo: "NO_AUTENTICADO", mensaje: "Origen de solicitud no permitido." },
        403,
      ),
    };
  }

  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso;
  }

  const config = obtenerConfigAuth();
  if (config.modo !== "cognito") {
    return {
      ok: false as const,
      respuesta: responder(
        { codigo: "PARAMETROS_INVALIDOS", mensaje: "No disponible en modo local." },
        400,
      ),
    };
  }

  const { accessToken } = acceso.sesion;
  if (!autenticacionReciente(accessToken)) {
    return { ok: false as const, respuesta: responderFallo("reautenticar") };
  }

  return { ok: true as const, config, accessToken };
}

export async function GET(request: NextRequest) {
  const acceso = verificarAccesoBff(request, false);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const config = obtenerConfigAuth();
  if (config.modo !== "cognito") {
    return responder({ disponible: false, activo: false });
  }

  const estado = await obtenerSegundoFactor(config, acceso.sesion.accessToken);
  return estado.ok
    ? responder({ disponible: true, activo: estado.datos.activo })
    : responderFallo(estado.fallo);
}

export async function POST(request: NextRequest) {
  const cambio = prepararCambio(request);
  if (!cambio.ok) {
    return cambio.respuesta;
  }

  const estado = await obtenerSegundoFactor(cambio.config, cambio.accessToken);
  if (!estado.ok) {
    return responderFallo(estado.fallo);
  }
  if (estado.datos.activo) {
    return responder(
      { codigo: "PARAMETROS_INVALIDOS", mensaje: "La verificación en dos pasos ya está activa." },
      409,
    );
  }

  const inicio = await iniciarSegundoFactor(cambio.config, cambio.accessToken);
  if (!inicio.ok) {
    return responderFallo(inicio.fallo);
  }

  const { secreto } = inicio.datos;
  const etiqueta = encodeURIComponent(`${EMISOR}:${estado.datos.correo}`);
  const parametros = new URLSearchParams({ secret: secreto, issuer: EMISOR }).toString();
  return responder({
    secreto,
    enlace: `otpauth://totp/${etiqueta}?${parametros.replaceAll("+", "%20")}`,
  });
}

export async function PUT(request: NextRequest) {
  const cambio = prepararCambio(request);
  if (!cambio.ok) {
    return cambio.respuesta;
  }

  const lectura = await leerJsonConLimite<unknown>(
    request,
    "PARAMETROS_INVALIDOS",
    MAX_CUERPO_BYTES,
  );
  if (!lectura.ok) {
    return lectura.respuesta;
  }

  const validado = ESQUEMA_CODIGO.safeParse(lectura.datos);
  if (!validado.success) {
    return responder(
      { codigo: "PARAMETROS_INVALIDOS", mensaje: "El código debe tener 6 dígitos." },
      400,
    );
  }

  const res = await confirmarSegundoFactor(cambio.config, cambio.accessToken, validado.data.codigo);
  return res.ok ? responder({ disponible: true, activo: true }) : responderFallo(res.fallo);
}

export async function DELETE(request: NextRequest) {
  const cambio = prepararCambio(request);
  if (!cambio.ok) {
    return cambio.respuesta;
  }

  const res = await desactivarSegundoFactor(cambio.config, cambio.accessToken);
  return res.ok ? responder({ disponible: true, activo: false }) : responderFallo(res.fallo);
}
