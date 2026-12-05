import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"

import { aoExpirarSessao, authService, ehErroDeRequisicao, mensagemDeErro, tokens } from "@/api/client"
import { separarNome, toUser, type TipoUsuarioFront, type User } from "@/api/adapters"
import type { PerfilDados, UsuarioApi } from "@/api/tipos"

/** Resultado de login e cadastro: sucesso, ou a mensagem a mostrar no formulário. */
export interface ResultadoAuth {
  success: boolean
  message?: string
}

export interface DadosCadastro {
  name: string
  email: string
  password: string
  userType: TipoUsuarioFront
  city?: string
  phone?: string
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<ResultadoAuth>
  register: (dados: DadosCadastro) => Promise<ResultadoAuth>
  logout: () => void
  updateProfile: (dados: PerfilDados) => Promise<User>
  uploadPhoto: (arquivo: File) => Promise<User>
  deleteAccount: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)
const USER_KEY = "chamaserv.user"

function lerUsuarioSalvo(): User | null {
  try {
    const salvo = localStorage.getItem(USER_KEY)
    return salvo && tokens.access ? (JSON.parse(salvo) as User) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(lerUsuarioSalvo)
  const [loading, setLoading] = useState(false)

  const salvarUsuario = useCallback((dadosApi: UsuarioApi) => {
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
      .catch((error: unknown) => {
        if (ehErroDeRequisicao(error) && error.response?.status === 401) logout()
      })
  }, [salvarUsuario, logout])

  const login = useCallback(
    async (email: string, password: string): Promise<ResultadoAuth> => {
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
            ehErroDeRequisicao(error) && error.response?.status === 401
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
    async ({ name, email, password, userType, city, phone }: DadosCadastro): Promise<ResultadoAuth> => {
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
    async (dados: PerfilDados) => {
      const { data } = await authService.updateMe(dados)
      return salvarUsuario(data)
    },
    [salvarUsuario]
  )

  const uploadPhoto = useCallback(
    async (arquivo: File) => {
      const { data } = await authService.uploadPhoto(arquivo)
      return salvarUsuario(data)
    },
    [salvarUsuario]
  )

  const deleteAccount = useCallback(async () => {
    await authService.deleteMe()
    logout()
  }, [logout])

  const value: AuthContextValue = {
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
