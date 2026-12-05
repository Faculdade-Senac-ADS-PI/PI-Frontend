import { useState } from "react"
import { Link, useLocation, useParams } from "react-router-dom"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageSquareText,
  Share2,
  ShieldCheck,
  Star,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { Reveal } from "@/components/shared/Reveal"
import { StarRating } from "@/components/shared/StarRating"
import { PageSkeleton } from "@/components/shared/PageSkeleton"
import { useWorker } from "@/hooks/useWorkers"
import { useAuth } from "@/contexts/AuthContext"
import { contractService, ehErroDeRequisicao, mensagemDeErro } from "@/api/client"
import { formatarNota, formatarPreco, tempoRelativo, type User, type Worker } from "@/api/adapters"
import type { ContratacaoApi } from "@/api/tipos"
import { cn } from "@/lib/utils"

function NotFoundCard({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="shell py-24">
      <div className="glass mx-auto max-w-lg rounded-3xl px-8 py-16 text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-foreground/10 bg-foreground/[0.04] text-muted-foreground">
          <Award className="h-7 w-7" />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold">{titulo}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{texto}</p>
        <Button className="mt-6" asChild>
          <Link to="/buscar">
            <ArrowLeft className="h-4 w-4" />
            Voltar para a busca
          </Link>
        </Button>
      </div>
    </div>
  )
}

interface RequestFormProps {
  worker: Worker
  user: User | null
  selectedService: string | null
  onSelectService: (id: string) => void
}

function RequestForm({ worker, user, selectedService, onSelectService }: RequestFormProps) {
  const queryClient = useQueryClient()
  const location = useLocation()
  const [mensagem, setMensagem] = useState("")
  const [enviado, setEnviado] = useState<ContratacaoApi | null>(null)

  const pedir = useMutation({
    mutationFn: () =>
      contractService.create({ servico: selectedService as string, mensagem }).then((res) => res.data),
    onSuccess: (data) => {
      setEnviado(data)
      setMensagem("")
      queryClient.invalidateQueries({ queryKey: ["contracts"] })
    },
  })

  if (!user) {
    return (
      <div className="space-y-2">
        <Button className="w-full" size="lg" asChild>
          <Link to="/login" state={{ from: location.pathname }}>
            Entre para contratar
            <ArrowLeft className="h-4 w-4 rotate-180" />
          </Link>
        </Button>
        <p className="text-center text-[11px] text-muted-foreground">
          Crie uma conta grátis para solicitar este serviço.
        </p>
      </div>
    )
  }

  if (user.id === worker.id) {
    return (
      <p className="rounded-xl border border-foreground/10 bg-foreground/[0.04] px-3 py-3 text-xs text-muted-foreground">
        Este é o seu perfil público. Os pedidos que você receber aparecem no{" "}
        <Link to="/dashboard" className="text-primary underline-offset-4 hover:underline">
          painel
        </Link>
        .
      </p>
    )
  }

  if (!worker.acceptingRequests) {
    return (
      <p className="rounded-xl border border-foreground/10 bg-foreground/[0.04] px-3 py-3 text-xs text-muted-foreground">
        {worker.name.split(" ")[0]} pausou o recebimento de novos pedidos no momento.
      </p>
    )
  }

  if (enviado) {
    return (
      <div className="animate-slide-down space-y-3 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-4 text-xs text-emerald-700 dark:text-emerald-300">
        <p className="flex items-center gap-2 font-semibold">
          <CheckCircle2 className="h-4 w-4" />
          Pedido enviado
        </p>
        <p>
          {worker.name.split(" ")[0]} vai analisar e responder pelo painel. O telefone de
          contato aparece assim que o pedido for aceito.
        </p>
        <div className="flex gap-2">
          <Button size="sm" asChild>
            <Link to="/dashboard">Acompanhar no painel</Link>
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setEnviado(null)}>
            Novo pedido
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        pedir.mutate()
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="servico">Serviço</Label>
        <select
          id="servico"
          value={selectedService || ""}
          onChange={(event) => onSelectService(event.target.value)}
          required
          className="h-11 w-full rounded-xl border border-foreground/10 bg-foreground/[0.04] px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
        >
          <option value="" disabled>
            Escolha um serviço
          </option>
          {worker.services.map((servico) => (
            <option key={servico.id} value={servico.id}>
              {servico.title} · {formatarPreco(servico.price)}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="mensagem">O que você precisa?</Label>
        <Textarea
          id="mensagem"
          value={mensagem}
          onChange={(event) => setMensagem(event.target.value)}
          placeholder="Ex.: trocar o chuveiro do banheiro, de preferência no sábado de manhã."
          minLength={10}
          maxLength={1000}
          rows={4}
          required
        />
      </div>
      {pedir.isError && (
        <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {mensagemDeErro(pedir.error)}
        </p>
      )}
      <Button
        type="submit"
        className="w-full"
        size="lg"
        disabled={pedir.isPending || !selectedService || mensagem.trim().length < 10}
      >
        {pedir.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <CalendarDays className="h-4 w-4" />
        )}
        Solicitar orçamento
      </Button>
    </form>
  )
}

export default function WorkerDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { data: worker, isLoading, isError, error, refetch } = useWorker(id)
  const [selectedService, setSelectedService] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)

  if (isLoading) return <PageSkeleton />

  if (isError) {
    if (ehErroDeRequisicao(error) && error.response?.status === 404) {
      return (
        <NotFoundCard
          titulo="Profissional não encontrado"
          texto="O perfil que você procura não existe ou foi removido."
        />
      )
    }
    return (
      <div className="shell py-24 text-center">
        <p className="text-sm text-muted-foreground">{mensagemDeErro(error)}</p>
        <Button className="mt-4" variant="outline" onClick={() => refetch()}>
          Tentar novamente
        </Button>
      </div>
    )
  }

  if (!worker) {
    return (
      <NotFoundCard
        titulo="Profissional não encontrado"
        texto="O perfil que você procura não existe ou foi removido."
      />
    )
  }

  const servicoEscolhido = selectedService || worker.services[0]?.id || null
  const nomeDoProfissional = worker.name
  const firstName = nomeDoProfissional.split(" ")[0]
  const temAvaliacoes = worker.reviewsCount > 0
  const totalDistribuicao = Object.values(worker.distribution || {}).reduce((a, b) => a + b, 0)

  async function compartilhar() {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: `${nomeDoProfissional} no ChamaServ`, url })
      } else {
        await navigator.clipboard.writeText(url)
        setCopiado(true)
        window.setTimeout(() => setCopiado(false), 2000)
      }
    } catch {
      // usuário cancelou o compartilhamento
    }
  }

  return (
    <div className="shell py-8 sm:py-12">
      <Reveal>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/buscar"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full border border-foreground/10 bg-foreground/[0.04]">
              <ArrowLeft className="h-4 w-4" />
            </span>
            Voltar para a busca
          </Link>

          <button
            type="button"
            onClick={compartilhar}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-foreground/10 bg-foreground/[0.04] px-3.5 text-xs font-medium text-muted-foreground transition-all duration-300 hover:border-foreground/20 hover:text-foreground"
          >
            <Share2 className="h-3.5 w-3.5" />
            {copiado ? "Link copiado" : "Compartilhar"}
          </button>
        </div>
      </Reveal>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start lg:gap-7">
        <div className="space-y-6">
          <Reveal delay={70}>
            <Card className="overflow-hidden p-0">
              <div className="relative h-32 overflow-hidden bg-gradient-to-br from-space-indigo via-[#1b2347] to-[#331f24] sm:h-36">
                <div className="absolute inset-0 grid-overlay opacity-50" />
                <div className="absolute -right-10 -top-16 h-52 w-52 rounded-full bg-golden-orange/25 blur-[70px]" />
                <div className="absolute -bottom-20 left-16 h-44 w-44 rounded-full bg-fiery-terracotta/20 blur-[70px]" />
                <div className="absolute right-5 top-5 flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3 py-1.5 text-[11px] text-white/90 backdrop-blur-md">
                  <span
                    className={cn(
                      "inline-flex h-2 w-2 rounded-full",
                      worker.acceptingRequests ? "bg-emerald-400" : "bg-white/40"
                    )}
                  />
                  {worker.acceptingRequests
                    ? "Aceitando novos pedidos"
                    : "Agenda pausada"}
                </div>
              </div>

              <CardContent className="relative px-6 pb-7">
                <div className="-mt-14 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex items-end gap-4">
                    <div className="relative shrink-0 rounded-full bg-gold-gradient p-[3px] shadow-glow">
                      <Avatar className="h-24 w-24 border-4 border-background">
                        {worker.photo && <AvatarImage src={worker.photo} alt={worker.name} />}
                        <AvatarFallback className="text-2xl">
                          {worker.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    </div>

                    <div className="pb-1">
                      <h1 className="font-display text-2xl font-bold sm:text-3xl">
                        {worker.name}
                      </h1>
                      {worker.title && (
                        <p className="mt-1 text-sm text-muted-foreground">{worker.title}</p>
                      )}
                    </div>
                  </div>

                  {worker.completedCount > 0 && (
                    <div className="flex flex-wrap gap-2 pb-1">
                      <Badge variant="success">
                        <BadgeCheck className="h-3 w-3" />
                        {worker.completedCount}{" "}
                        {worker.completedCount === 1 ? "serviço concluído" : "serviços concluídos"}
                      </Badge>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                  {temAvaliacoes ? (
                    <StarRating rating={worker.rating} reviews={worker.reviewsCount} />
                  ) : (
                    <span className="text-xs text-muted-foreground">Ainda sem avaliações</span>
                  )}
                  {worker.city && (
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="h-4 w-4 text-primary/70" />
                      {worker.city}
                    </span>
                  )}
                  {worker.yearsExperience ? (
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Award className="h-4 w-4 text-primary/70" />
                      {worker.yearsExperience}{" "}
                      {worker.yearsExperience === 1 ? "ano" : "anos"} de experiência
                    </span>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {worker.categoryDetails.map((category) => (
                    <Link key={category.slug} to={`/buscar/categoria/${category.slug}`}>
                      <Badge
                        variant="outline"
                        className="transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        {category.nome}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          </Reveal>

          {worker.description && (
            <Reveal delay={120}>
              <Card>
                <CardContent className="p-6 md:p-7">
                  <h2 className="font-display text-lg font-semibold">Sobre o profissional</h2>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {worker.description}
                  </p>
                </CardContent>
              </Card>
            </Reveal>
          )}

          <Reveal delay={160}>
            <Card>
              <CardContent className="p-6 md:p-7">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold">Serviços oferecidos</h2>
                  <Briefcase className="h-4 w-4 text-primary/60" />
                </div>

                <div className="mt-5 space-y-3">
                  {worker.services.map((servico) => {
                    const ativo = servico.id === servicoEscolhido
                    return (
                      <div
                        key={servico.id}
                        className={cn(
                          "rounded-2xl border p-4 transition-colors duration-300",
                          ativo
                            ? "border-primary/30 bg-primary/[0.06]"
                            : "border-foreground/[0.07] bg-foreground/[0.025]"
                        )}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground">{servico.title}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {servico.category?.nome}
                              {servico.location ? ` · ${servico.location}` : ""}
                            </p>
                          </div>
                          <p className="font-display text-base font-bold text-foreground">
                            {formatarPreco(servico.price)}
                          </p>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                          {servico.description}
                        </p>
                        {!ativo && (
                          <button
                            type="button"
                            onClick={() => setSelectedService(servico.id)}
                            className="mt-3 text-xs font-medium text-primary underline-offset-4 hover:underline"
                          >
                            Pedir este serviço
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={200}>
            <Card>
              <CardContent className="p-6 md:p-7">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold">Avaliações</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Feitas por clientes depois de um serviço concluído
                    </p>
                  </div>
                  {temAvaliacoes && <StarRating rating={worker.rating} showValue />}
                </div>

                {!temAvaliacoes ? (
                  <div className="mt-6 flex items-center gap-3 rounded-2xl border border-dashed border-foreground/15 px-4 py-6 text-sm text-muted-foreground">
                    <MessageSquareText className="h-5 w-5 shrink-0 text-primary/60" />
                    {firstName} ainda não recebeu avaliações. Elas aparecem aqui depois que
                    um serviço é concluído pela plataforma.
                  </div>
                ) : (
                  <>
                    <div className="mt-6 grid gap-6 sm:grid-cols-[10rem_1fr] sm:items-center">
                      <div className="rounded-2xl border border-foreground/[0.07] bg-foreground/[0.03] px-4 py-5 text-center">
                        <p className="font-display text-4xl font-extrabold">
                          {formatarNota(worker.rating)}
                        </p>
                        <StarRating
                          rating={worker.rating}
                          showValue={false}
                          starClassName="h-3.5 w-3.5"
                          className="mt-2 justify-center"
                        />
                        <p className="mt-2 text-[11px] text-muted-foreground">
                          {worker.reviewsCount}{" "}
                          {worker.reviewsCount === 1 ? "avaliação" : "avaliações"}
                        </p>
                      </div>

                      <div className="space-y-2">
                        {["5", "4", "3", "2", "1"].map((estrelas) => {
                          const quantidade = worker.distribution?.[estrelas] || 0
                          const proporcao = totalDistribuicao ? quantidade / totalDistribuicao : 0
                          return (
                            <div key={estrelas} className="flex items-center gap-3">
                              <span className="flex w-8 items-center gap-1 text-[11px] text-muted-foreground">
                                {estrelas}
                                <Star className="h-2.5 w-2.5 fill-golden-orange text-golden-orange" />
                              </span>
                              <div className="bar-track h-2">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-golden-orange to-fiery-terracotta"
                                  style={{ width: `${proporcao * 100}%` }}
                                />
                              </div>
                              <span className="w-9 text-right text-[11px] text-muted-foreground">
                                {quantidade}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    <div className="mt-6 space-y-3">
                      {worker.reviews.map((review) => (
                        <div
                          key={review.id}
                          className="rounded-2xl border border-foreground/[0.07] bg-foreground/[0.025] p-4"
                        >
                          <div className="flex items-start gap-3">
                            <Avatar className="h-9 w-9 border border-foreground/10">
                              {review.photo && <AvatarImage src={review.photo} alt={review.name} />}
                              <AvatarFallback>{review.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-foreground">
                                  {review.name}
                                </p>
                                <span className="text-[11px] text-muted-foreground">
                                  {tempoRelativo(review.date)}
                                </span>
                              </div>
                              <StarRating
                                rating={review.rating}
                                showValue={false}
                                starClassName="h-3 w-3"
                                className="mt-1"
                              />
                              {review.service && (
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                  {review.service}
                                </p>
                              )}
                              {review.text && (
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                  {review.text}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </Reveal>
        </div>

        <div className="space-y-4 lg:sticky lg:top-24">
          <Reveal delay={100}>
            <Card className="relative overflow-hidden border-primary/20">
              <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/15 blur-3xl" />
              <CardContent className="relative p-6">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  A partir de
                </p>
                <p className="mt-1 font-display text-4xl font-extrabold text-foreground">
                  {formatarPreco(worker.price)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  O valor final é combinado direto com o profissional.
                </p>

                <Separator className="my-5" />

                <RequestForm
                  worker={worker}
                  user={user}
                  selectedService={servicoEscolhido}
                  onSelectService={setSelectedService}
                />
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={160}>
            <Card>
              <CardContent className="p-6">
                <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Como funciona
                </h3>
                <ul className="mt-4 space-y-3 text-xs text-muted-foreground">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    Você descreve o que precisa e o profissional aceita ou recusa
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    O telefone de contato só aparece depois do aceite
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    Avaliações só de quem teve o serviço concluído
                  </li>
                </ul>
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={200}>
            <div className="rounded-2xl border border-foreground/[0.07] bg-foreground/[0.025] px-5 py-4 text-[11px] leading-relaxed text-muted-foreground">
              O pagamento é combinado diretamente com o profissional. O ChamaServ não
              processa pagamentos nem guarda dados financeiros.
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  )
}
