import { createContext, useCallback, useContext, useEffect, useState } from "react"

import { aoExpirarSessao, authService, mensagemDeErro, tokens } from "@/api/client"
import { separarNome, toUser } from "@/api/adapters"

const AuthContext = createContext(null)
const USER_KEY = "chamaserv.user"

function lerUsuarioSalvo() {
  try {
    const salvo = localStorage.getItem(USER_KEY)
    return salvo && tokens.access ? JSON.parse(salvo) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(lerUsuarioSalvo)
  const [loading, setLoading] = useState(false)

  const salvarUsuario = useCallback((dadosApi) => {
    const usuario = toUser(dadosApi)
    localStorage.setItem(USER_KEY, JSON.stringify(usuario))
    setUser(usuario)
    return usuario
  }, [])

  const logout = useCallback(() => {
    tokens.clear()
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }, [])

  // Sessão expirada (refresh token inválido): sai da conta
  useEffect(() => aoExpirarSessao(logout), [logout])

  // Ao abrir o site com uma sessão salva, atualiza os dados do perfil
  useEffect(() => {
    if (!tokens.access) return
    authService
      .getMe()
      .then((res) => salvarUsuario(res.data))
      .catch((error) => {
        if (error.response?.status === 401) logout()
      })
  }, [salvarUsuario, logout])

  const login = useCallback(
    async (email, password) => {
      setLoading(true)
      try {
        const { data } = await authService.login(email.trim(), password)
        tokens.save(data)
        const perfil = await authService.getMe()
        salvarUsuario(perfil.data)
        return { success: true }
      } catch (error) {
        tokens.clear()
        return {
          success: false,
          message:
            error.response?.status === 401
              ? "E-mail ou senha incorretos."
              : mensagemDeErro(error, "Erro ao fazer login."),
        }
      } finally {
        setLoading(false)
      }
    },
    [salvarUsuario]
  )

  const register = useCallback(
    async ({ name, email, password, userType, city, phone }) => {
      setLoading(true)
      try {
        await authService.register({
          ...separarNome(name),
          email: email.trim(),
          password,
          password2: password,
          tipo_usuario: userType === "worker" ? "profissional" : "cliente",
          endereco: city || "",
          telefone: phone || "",
        })
      } catch (error) {
        setLoading(false)
        return { success: false, message: mensagemDeErro(error, "Erro ao criar conta.") }
      }
      setLoading(false)
      return login(email, password)
    },
    [login]
  )

  const updateProfile = useCallback(
    async (dados) => {
      const { data } = await authService.updateMe(dados)
      return salvarUsuario(data)
    },
    [salvarUsuario]
  )

  const uploadPhoto = useCallback(
    async (arquivo) => {
      const { data } = await authService.uploadPhoto(arquivo)
      return salvarUsuario(data)
    },
    [salvarUsuario]
  )

  const deleteAccount = useCallback(async () => {
    await authService.deleteMe()
    logout()
  }, [logout])

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateProfile,
    uploadPhoto,
    deleteAccount,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider")
  }
  return context
}
