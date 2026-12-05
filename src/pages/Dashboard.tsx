import { useMemo, useState, type ChangeEvent } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  Inbox,
  Loader2,
  Mail,
  Pencil,
  Phone,
  PlusCircle,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  UserRound,
  type LucideIcon,
} from "lucide-react"

import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Reveal } from "@/components/shared/Reveal"
import { useCategories } from "@/hooks/useWorkers"
import { contractService, itens, mensagemDeErro, servicoService } from "@/api/client"
import {
  STATUS_CONTRATACAO,
  formatarPreco,
  tempoRelativo,
  type Category,
  type User,
} from "@/api/adapters"
import type {
  AcaoContratacao,
  AvaliarDados,
  ContratacaoApi,
  PessoaApi,
  ServicoApi,
  ServicoDados,
  TipoPreco,
} from "@/api/tipos"
import { cn } from "@/lib/utils"

const TONES: Record<string, string> = {
  gold: "border-primary/25 bg-primary/10 text-primary",
  tiger: "border-tiger-orange/25 bg-tiger-orange/10 text-tiger-orange",
  terracotta: "border-fiery-terracotta/25 bg-fiery-terracotta/10 text-fiery-terracotta",
  emerald: "border-emerald-400/25 bg-emerald-400/10 text-emerald-600 dark:text-emerald-300",
}

const ROTULOS_ACAO: Record<Exclude<AcaoContratacao, "avaliar">, string> = {
  aceitar: "Aceitar",
  recusar: "Recusar",
  concluir: "Marcar como concluído",
  cancelar: "Cancelar pedido",
}

interface StatCardProps {
  icon: LucideIcon
  label: string
  value: string | number
  hint: string
  tone?: keyof typeof TONES
  delay?: number
}

function StatCard({ icon: Icon, label, value, hint, tone = "gold", delay = 0 }: StatCardProps) {
  return (
    <Reveal delay={delay}>
      <Card className="card-lift relative overflow-hidden p-5">
        <div className="relative flex items-start justify-between gap-3">
          <p className="text-xs text-muted-foreground">{label}</p>
          <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl border", TONES[tone])}>
            <Icon className="h-4 w-4" />
          </span>
        </div>
        <p className="relative mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          {value}
        </p>
        <p className="relative mt-1 text-[11px] text-muted-foreground">{hint}</p>
      </Card>
    </Reveal>
  )
}

interface ReviewFormProps {
  onSubmit: (dados: AvaliarDados) => void
  pending: boolean
}

function ReviewForm({ onSubmit, pending }: ReviewFormProps) {
  const [nota, setNota] = useState(0)
  const [comentario, setComentario] = useState("")

  return (
    <form
      className="mt-3 space-y-2 rounded-xl border border-primary/20 bg-primary/[0.05] p-3"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit({ nota, comentario })
      }}
    >
      <p className="text-xs font-semibold text-foreground">Como foi o serviço?</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Nota de 1 a 5">
        {[1, 2, 3, 4, 5].map((valor) => (
          <button
            key={valor}
            type="button"
            role="radio"
            aria-checked={nota === valor}
            aria-label={`${valor} ${valor === 1 ? "estrela" : "estrelas"}`}
            onClick={() => setNota(valor)}
            className="rounded-md p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
          >
            <Star
              className={cn(
                "h-6 w-6 transition-colors",
                valor <= nota ? "fill-golden-orange text-golden-orange" : "text-foreground/25"
              )}
            />
          </button>
        ))}
      </div>
      <Textarea
        value={comentario}
        onChange={(event) => setComentario(event.target.value)}
        placeholder="Conte como foi (opcional)"
        maxLength={1000}
        rows={2}
      />
      <Button type="submit" size="sm" disabled={!nota || pending}>
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
        Enviar avaliação
      </Button>
    </form>
  )
}

function ContractItem({ contrato }: { contrato: ContratacaoApi }) {
  const queryClient = useQueryClient()
  const [avaliando, setAvaliando] = useState(false)
  const outro: PessoaApi = contrato.papel === "cliente" ? contrato.profissional : contrato.cliente
  const status = STATUS_CONTRATACAO[contrato.status] || { label: contrato.status_display, variant: "secondary" }

  const acao = useMutation({
    mutationFn: ({ nome, dados }: { nome: AcaoContratacao; dados?: AvaliarDados }) =>
      contractService.acao(contrato.id, nome, dados),
    onSuccess: () => {
      setAvaliando(false)
      queryClient.invalidateQueries({ queryKey: ["contracts"] })
      queryClient.invalidateQueries({ queryKey: ["workers"] })
    },
  })

  const acoesDeStatus = contrato.acoes.filter(
    (nome): nome is Exclude<AcaoContratacao, "avaliar"> => nome !== "avaliar"
  )

  return (
    <div className="rounded-2xl border border-foreground/[0.07] bg-foreground/[0.025] p-4">
      <div className="flex items-start gap-3">
        <Avatar className="h-10 w-10 shrink-0 border border-foreground/10">
          {outro.foto_perfil && <AvatarImage src={outro.foto_perfil} alt={outro.nome} />}
          <AvatarFallback>{outro.nome.charAt(0)}</AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-sm font-semibold text-foreground">{contrato.servico.titulo}</p>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {contrato.papel === "cliente" ? "Profissional" : "Cliente"}: {outro.nome} ·{" "}
            {tempoRelativo(contrato.criado_em)} · {formatarPreco(contrato.servico.preco)}
          </p>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
            {contrato.mensagem}
          </p>

          {(outro.telefone || outro.email) && (
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/85">
              {outro.telefone && (
                <a href={`tel:${outro.telefone}`} className="inline-flex items-center gap-1.5 hover:text-primary">
                  <Phone className="h-3.5 w-3.5 text-primary" />
                  {outro.telefone}
                </a>
              )}
              {outro.email && (
                <a href={`mailto:${outro.email}`} className="inline-flex items-center gap-1.5 hover:text-primary">
                  <Mail className="h-3.5 w-3.5 text-primary" />
                  {outro.email}
                </a>
              )}
            </div>
          )}

          {contrato.avaliacao && (
            <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Star className="h-3.5 w-3.5 fill-golden-orange text-golden-orange" />
              Avaliado com nota {contrato.avaliacao.nota}
              {contrato.avaliacao.comentario ? ` · “${contrato.avaliacao.comentario}”` : ""}
            </div>
          )}

          {(acoesDeStatus.length > 0 || contrato.acoes.includes("avaliar")) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {acoesDeStatus.map((nome) => (
                <Button
                  key={nome}
                  size="sm"
                  variant={nome === "aceitar" || nome === "concluir" ? "default" : "outline"}
                  disabled={acao.isPending}
                  onClick={() => {
                    if (nome === "cancelar" || nome === "recusar") {
                      if (!window.confirm(`Tem certeza que deseja ${nome} este pedido?`)) return
                    }
                    acao.mutate({ nome })
                  }}
                >
                  {ROTULOS_ACAO[nome]}
                </Button>
              ))}
              {contrato.acoes.includes("avaliar") && !avaliando && (
                <Button size="sm" onClick={() => setAvaliando(true)}>
                  <Star className="h-3.5 w-3.5" />
                  Avaliar
                </Button>
              )}
            </div>
          )}

          {avaliando && (
            <ReviewForm
              pending={acao.isPending}
              onSubmit={(dados) => acao.mutate({ nome: "avaliar", dados })}
            />
          )}

          {acao.isError && (
            <p className="mt-2 text-xs text-destructive">{mensagemDeErro(acao.error)}</p>
          )}
        </div>
      </div>
    </div>
  )
}

interface ContractsCardProps {
  contratos: ContratacaoApi[]
  isLoading: boolean
  isError: boolean
  error: unknown
  isWorker: boolean
}

function ContractsCard({ contratos, isLoading, isError, error, isWorker }: ContractsCardProps) {
  const [filtro, setFiltro] = useState("abertos")
  const filtros = [
    { id: "abertos", label: "Em aberto", teste: (c: ContratacaoApi) => ["pendente", "aceita"].includes(c.status) },
    { id: "concluidos", label: "Concluídos", teste: (c: ContratacaoApi) => c.status === "concluida" },
    { id: "todos", label: "Todos", teste: () => true },
  ]
  const lista = contratos.filter(filtros.find((f) => f.id === filtro)?.teste ?? (() => true))

  return (
    <Card>
      <CardContent className="p-6 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">
              {isWorker ? "Pedidos e contratações" : "Meus pedidos"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {isWorker
                ? "Responda os pedidos recebidos e marque os serviços concluídos."
                : "Acompanhe cada pedido e avalie depois que o serviço for concluído."}
            </p>
          </div>
          <div className="flex gap-1 rounded-full border border-foreground/10 bg-foreground/[0.04] p-1">
            {filtros.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFiltro(item.id)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  filtro === item.id
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {isLoading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Carregando pedidos...
            </div>
          ) : isError ? (
            <p className="py-6 text-sm text-destructive">{mensagemDeErro(error)}</p>
          ) : lista.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-foreground/15 px-4 py-10 text-center">
              <Inbox className="h-6 w-6 text-muted-foreground" />
              <p className="mt-3 text-sm text-muted-foreground">
                {filtro === "abertos"
                  ? "Nenhum pedido em aberto."
                  : filtro === "concluidos"
                    ? "Nenhum serviço concluído ainda."
                    : "Você ainda não tem pedidos."}
              </p>
              {!isWorker && (
                <Button size="sm" variant="outline" className="mt-4" asChild>
                  <Link to="/buscar">
                    <Search className="h-3.5 w-3.5" />
                    Buscar profissionais
                  </Link>
                </Button>
              )}
            </div>
          ) : (
            lista.map((contrato) => <ContractItem key={contrato.id} contrato={contrato} />)
          )}
        </div>
      </CardContent>
    </Card>
  )
}

/** Estado do formulário de serviço (os campos de texto ficam como texto até o envio). */
interface FormServico {
  titulo: string
  categoria: number | ""
  descricao: string
  tipo_preco: TipoPreco
  preco: string
  localizacao: string
  ativo: boolean
}

const SERVICO_VAZIO: FormServico = {
  titulo: "",
  categoria: "",
  descricao: "",
  tipo_preco: "fixo",
  preco: "",
  localizacao: "",
  ativo: true,
}

interface ServiceFormProps {
  inicial?: Partial<FormServico> & { id?: string }
  categorias: Category[]
  onCancel: () => void
  onSaved: () => void
  cidadePadrao?: string
}

function ServiceForm({ inicial, categorias, onCancel, onSaved, cidadePadrao }: ServiceFormProps) {
  const [form, setForm] = useState<FormServico>(() => ({
    ...SERVICO_VAZIO,
    localizacao: cidadePadrao || "",
    ...inicial,
  }))
  const editando = Boolean(inicial?.id)

  const salvar = useMutation({
    mutationFn: () => {
      const dados: ServicoDados = {
        titulo: form.titulo.trim(),
        categoria: Number(form.categoria),
        descricao: form.descricao.trim(),
        tipo_preco: form.tipo_preco,
        preco: form.tipo_preco === "fixo" ? form.preco : null,
        localizacao: form.localizacao.trim(),
        ativo: form.ativo,
      }
      return inicial?.id ? servicoService.update(inicial.id, dados) : servicoService.create(dados)
    },
    onSuccess: onSaved,
  })

  function alterar(campo: keyof FormServico) {
    return (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const alvo = event.target
      const valor = alvo instanceof HTMLInputElement && alvo.type === "checkbox" ? alvo.checked : alvo.value
      setForm((atual) => ({ ...atual, [campo]: valor }))
    }
  }

  const campoSelect =
    "h-11 w-full rounded-xl border border-foreground/10 bg-foreground/[0.04] px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"

  return (
    <form
      className="space-y-4 rounded-2xl border border-primary/20 bg-primary/[0.04] p-4"
      onSubmit={(event) => {
        event.preventDefault()
        salvar.mutate()
      }}
    >
      <p className="text-sm font-semibold text-foreground">
        {editando ? "Editar serviço" : "Novo serviço"}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="titulo">Título</Label>
          <Input id="titulo" value={form.titulo} onChange={alterar("titulo")} maxLength={200} required placeholder="Ex.: Instalação de chuveiro elétrico" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="categoria">Categoria</Label>
          <select id="categoria" value={form.categoria} onChange={alterar("categoria")} required className={campoSelect}>
            <option value="" disabled>
              Escolha
            </option>
            {categorias.map((categoria) => (
              <option key={categoria.apiId} value={categoria.apiId}>
                {categoria.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="localizacao">Cidade de atendimento</Label>
          <Input id="localizacao" value={form.localizacao} onChange={alterar("localizacao")} maxLength={200} placeholder="Ex.: Fortaleza, CE" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tipo_preco">Preço</Label>
          <select id="tipo_preco" value={form.tipo_preco} onChange={alterar("tipo_preco")} className={campoSelect}>
            <option value="fixo">A partir de um valor</option>
            <option value="a_combinar">A combinar</option>
          </select>
        </div>
        {form.tipo_preco === "fixo" && (
          <div className="space-y-1.5">
            <Label htmlFor="preco">Valor (R$)</Label>
            <Input id="preco" type="number" min="0" step="0.01" value={form.preco ?? ""} onChange={alterar("preco")} required />
          </div>
        )}
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="descricao">Descrição</Label>
          <Textarea id="descricao" value={form.descricao} onChange={alterar("descricao")} rows={3} required placeholder="O que está incluso, materiais, prazos..." />
        </div>
        <label className="flex items-center gap-2 text-sm text-foreground/85 sm:col-span-2">
          <input type="checkbox" checked={form.ativo} onChange={alterar("ativo")} className="h-4 w-4 accent-[hsl(var(--primary))]" />
          Visível na busca
        </label>
      </div>
      {salvar.isError && <p className="text-xs text-destructive">{mensagemDeErro(salvar.error)}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={salvar.isPending}>
          {salvar.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Salvar serviço
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}

function MyServicesCard({ user }: { user: User }) {
  const queryClient = useQueryClient()
  const categorias = useCategories().data || []
  const [editando, setEditando] = useState<"novo" | ServicoApi | null>(null)
  const idEditando = typeof editando === "object" && editando ? editando.id : null
  const servicos = useQuery({
    queryKey: ["my-services"],
    queryFn: () => servicoService.meus().then((res) => itens(res.data)),
  })

  const remover = useMutation({
    mutationFn: (id: string) => servicoService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-services"] })
      queryClient.invalidateQueries({ queryKey: ["workers"] })
    },
  })

  function aoSalvar() {
    setEditando(null)
    queryClient.invalidateQueries({ queryKey: ["my-services"] })
    queryClient.invalidateQueries({ queryKey: ["workers"] })
    queryClient.invalidateQueries({ queryKey: ["categories"] })
  }

  const nomeParaId = Object.fromEntries(categorias.map((c) => [c.name, c.apiId]))
  const lista = servicos.data || []

  return (
    <Card id="meus-servicos">
      <CardContent className="p-6 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">Meus serviços</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              É o que os clientes veem no seu perfil e na busca.
            </p>
          </div>
          {editando === null && (
            <Button size="sm" onClick={() => setEditando("novo")}>
              <PlusCircle className="h-4 w-4" />
              Novo serviço
            </Button>
          )}
        </div>

        <div className="mt-5 space-y-3">
          {editando === "novo" && (
            <ServiceForm
              categorias={categorias}
              cidadePadrao={user.city}
              onCancel={() => setEditando(null)}
              onSaved={aoSalvar}
            />
          )}

          {servicos.isLoading ? (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Carregando serviços...
            </div>
          ) : lista.length === 0 && editando !== "novo" ? (
            <div className="rounded-2xl border border-dashed border-foreground/15 px-4 py-8 text-center text-sm text-muted-foreground">
              Você ainda não publicou serviços. Publique o primeiro para aparecer na busca.
            </div>
          ) : (
            lista.map((servico) =>
              idEditando === servico.id ? (
                <ServiceForm
                  key={servico.id}
                  categorias={categorias}
                  inicial={{
                    ...servico,
                    categoria: nomeParaId[servico.categoria] ?? "",
                    preco: servico.preco ?? "",
                  }}
                  onCancel={() => setEditando(null)}
                  onSaved={aoSalvar}
                />
              ) : (
                <div
                  key={servico.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-foreground/[0.07] bg-foreground/[0.025] p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-semibold text-foreground">{servico.titulo}</p>
                      {!servico.ativo && <Badge variant="outline">Oculto</Badge>}
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {servico.categoria}
                      {servico.localizacao ? ` · ${servico.localizacao}` : ""} ·{" "}
                      {formatarPreco(servico.preco)}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" aria-label="Editar serviço" onClick={() => setEditando(servico)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Remover serviço"
                      disabled={remover.isPending}
                      onClick={() => {
                        if (window.confirm("Remover este serviço? Se ele já tiver pedidos, ficará apenas oculto.")) {
                          remover.mutate(servico.id)
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )
            )
          )}
          {remover.isError && <p className="text-xs text-destructive">{mensagemDeErro(remover.error)}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

function QuickActions({ isWorker, userId }: { isWorker: boolean; userId: string }) {
  const actions = isWorker
    ? [
        { icon: PlusCircle, label: "Publicar um serviço", to: "#meus-servicos" },
        { icon: Eye, label: "Ver meu perfil público", to: `/profissional/${userId}` },
        { icon: UserRound, label: "Atualizar meu perfil", to: "/perfil" },
        { icon: Search, label: "Ver a busca como cliente", to: "/buscar" },
      ]
    : [
        { icon: Search, label: "Buscar profissionais", to: "/buscar" },
        { icon: UserRound, label: "Editar meu perfil", to: "/perfil" },
      ]

  return (
    <Card>
      <CardContent className="p-6">
        <h2 className="font-display text-sm font-semibold">Ações rápidas</h2>
        <div className="mt-4 space-y-1.5">
          {actions.map(({ icon: Icon, label, to }) => {
            const classe =
              "group flex items-center gap-3 rounded-xl border border-transparent px-2.5 py-2.5 text-xs font-medium text-muted-foreground transition-all duration-300 hover:border-foreground/10 hover:bg-foreground/[0.05] hover:text-foreground"
            const conteudo = (
              <>
                <span className="grid h-8 w-8 place-items-center rounded-lg border border-foreground/10 bg-foreground/[0.04] text-primary/80 transition-colors group-hover:border-primary/30 group-hover:text-primary">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                {label}
                <ArrowUpRight className="ml-auto h-3.5 w-3.5 opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100" />
              </>
            )
            return to.startsWith("#") ? (
              <a key={label} href={to} className={classe}>
                {conteudo}
              </a>
            ) : (
              <Link key={label} to={to} className={classe}>
                {conteudo}
              </Link>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

function ProfileProgress({ user, isWorker }: { user: User; isWorker: boolean }) {
  const itens = [
    Boolean(user.phone),
    Boolean(user.city),
    (user.bio || "").trim().length >= 40,
    Boolean(user.photoUrl),
    ...(isWorker ? [Boolean(user.profession)] : []),
  ]
  const completion = Math.round((itens.filter(Boolean).length / itens.length) * 100)
  if (completion === 100) return null

  return (
    <Card className="relative overflow-hidden border-primary/15">
      <CardContent className="relative p-6">
        <div className="flex items-center gap-4">
          <div
            className="grid h-[70px] w-[70px] shrink-0 place-items-center rounded-full"
            style={{
              background: `conic-gradient(hsl(var(--primary)) ${completion * 3.6}deg, hsl(var(--foreground) / 0.08) 0deg)`,
            }}
          >
            <div className="grid h-[58px] w-[58px] place-items-center rounded-full bg-card">
              <span className="font-display text-sm font-bold">{completion}%</span>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Complete seu perfil</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              {isWorker
                ? "Foto, profissão e uma boa descrição passam mais confiança."
                : "Telefone e cidade ajudam o profissional a te atender."}
            </p>
          </div>
        </div>
        <Button size="sm" className="mt-4 w-full" asChild>
          <Link to="/perfil">
            Completar perfil
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const isWorker = user?.userType === "worker"
  const firstName = user?.name?.split(" ")[0] || "visitante"

  const contratos = useQuery({
    queryKey: ["contracts"],
    queryFn: () => contractService.list().then((res) => itens(res.data)),
    refetchInterval: 60 * 1000,
  })

  const lista = useMemo(() => contratos.data || [], [contratos.data])

  const stats = useMemo(() => {
    const recebidos = lista.filter((c) => c.papel === "profissional")
    const feitos = lista.filter((c) => c.papel === "cliente")
    if (isWorker) {
      const notas = recebidos.flatMap((c) => (c.avaliacao ? [c.avaliacao.nota] : []))
      const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null
      return [
        { icon: Inbox, label: "Pedidos novos", value: recebidos.filter((c) => c.status === "pendente").length, hint: "Aguardando sua resposta", tone: "gold" },
        { icon: Clock3, label: "Em andamento", value: recebidos.filter((c) => c.status === "aceita").length, hint: "Pedidos aceitos", tone: "tiger" },
        { icon: CheckCircle2, label: "Concluídos", value: recebidos.filter((c) => c.status === "concluida").length, hint: "Pela plataforma", tone: "emerald" },
        { icon: Star, label: "Avaliação média", value: media ? media.toFixed(1).replace(".", ",") : "—", hint: `${notas.length} ${notas.length === 1 ? "avaliação" : "avaliações"}`, tone: "terracotta" },
      ]
    }
    return [
      { icon: Send, label: "Pedidos enviados", value: feitos.length, hint: "Desde o cadastro", tone: "gold" },
      { icon: Clock3, label: "Em aberto", value: feitos.filter((c) => ["pendente", "aceita"].includes(c.status)).length, hint: "Aguardando ou aceitos", tone: "tiger" },
      { icon: CheckCircle2, label: "Concluídos", value: feitos.filter((c) => c.status === "concluida").length, hint: "Serviços finalizados", tone: "emerald" },
      { icon: Star, label: "Avaliações feitas", value: feitos.filter((c) => c.avaliacao).length, hint: "Ajudam outros clientes", tone: "terracotta" },
    ]
  }, [lista, isWorker])

  const today = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(new Date())
  const formattedDate = today.charAt(0).toUpperCase() + today.slice(1)

  // A rota é protegida (ProtectedRoute), então aqui sempre há um usuário logado.
  if (!user) return null

  return (
    <div className="shell py-8 sm:py-12">
      <Reveal>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="rounded-full bg-gold-gradient p-[2px] shadow-glow">
              <Avatar className="h-16 w-16 border-2 border-background sm:h-[4.5rem] sm:w-[4.5rem]">
                {user?.photoUrl && <AvatarImage src={user.photoUrl} alt={user?.name} />}
                <AvatarFallback className="text-xl">
                  {user?.name ? user.name.charAt(0) : <UserRound />}
                </AvatarFallback>
              </Avatar>
            </div>

            <div>
              <span className="eyebrow">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                {isWorker ? "Painel do profissional" : "Painel do contratante"}
              </span>
              <h1 className="mt-3 font-display text-2xl font-bold sm:text-3xl">Olá, {firstName}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {formattedDate}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="h-3.5 w-3.5" />
                  {isWorker ? user?.profession || "Profissional" : "Contratante"}
                  {user?.city ? ` · ${user.city}` : ""}
                </span>
              </p>
            </div>
          </div>

          <Button asChild>
            {isWorker ? (
              <a href="#meus-servicos">
                <PlusCircle className="h-4 w-4" />
                Novo serviço
              </a>
            ) : (
              <Link to="/buscar">
                <Search className="h-4 w-4" />
                Buscar profissionais
              </Link>
            )}
          </Button>
        </div>
      </Reveal>

      <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => (
          <StatCard key={stat.label} {...stat} delay={index * 70} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_20rem] xl:items-start">
        <div className="space-y-6">
          <Reveal delay={100}>
            <ContractsCard
              contratos={lista}
              isLoading={contratos.isLoading}
              isError={contratos.isError}
              error={contratos.error}
              isWorker={isWorker}
            />
          </Reveal>

          {isWorker && (
            <Reveal delay={150}>
              <MyServicesCard user={user} />
            </Reveal>
          )}
        </div>

        <div className="space-y-4">
          <Reveal delay={130}>
            <QuickActions isWorker={isWorker} userId={user.id} />
          </Reveal>
          <Reveal delay={170}>
            <ProfileProgress user={user} isWorker={isWorker} />
          </Reveal>
          <Reveal delay={210}>
            <div className="rounded-2xl border border-foreground/[0.07] bg-foreground/[0.025] px-5 py-4 text-[11px] leading-relaxed text-muted-foreground">
              O telefone e o e-mail das duas partes aparecem aqui assim que um pedido é
              aceito. O pagamento é combinado diretamente entre vocês.
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  )
}
