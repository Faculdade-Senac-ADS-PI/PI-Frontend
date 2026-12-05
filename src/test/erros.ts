import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios"

/** Monta um erro de requisição como o axios devolve (com resposta e corpo). */
export function erroHttp(status: number, data?: unknown) {
  return new AxiosError(
    "falhou",
    "ERR_BAD_REQUEST",
    undefined,
    undefined,
    { status, data, statusText: "", headers: {}, config: {} as InternalAxiosRequestConfig } as AxiosResponse
  )
}

/** Resposta de sucesso de uma chamada à API. */
export function resposta<T>(data: T) {
  return { data, status: 200, statusText: "OK", headers: {}, config: {} } as AxiosResponse<T>
}
