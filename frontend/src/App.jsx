import { useEffect, useState } from 'react';
import { ApiError, apiRequest, getFeedback } from './api.js';

const USER_TYPES = new Set(['comum', 'adm']);
const PRIORITIES = ['BAIXO', 'MEDIO', 'ALTO', 'PENDENTE'];
const STATUSES = ['PENDENTE', 'RESOLVIDO'];

function getStoredUserType() {
  try {
    const stored = window.localStorage.getItem('tipo_usuario');
    return USER_TYPES.has(stored) ? stored : null;
  } catch {
    return null;
  }
}

function Brand({ compact = false }) {
  return (
    <div className="flex items-center gap-3">
      <div className="brand-mark flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-white">
        A
      </div>
      <div>
        <p className="text-lg font-bold tracking-tight text-slate-900">Atende</p>
        {!compact && <p className="text-xs font-medium text-slate-500">Suporte técnico</p>}
      </div>
    </div>
  );
}

function Spinner({ label }) {
  return (
    <div className="flex items-center justify-center gap-3 py-5 text-sm font-medium text-slate-600" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

function FeedbackModal({ notice, onClose }) {
  if (!notice) return null;

  const styles = {
    success: {
      icon: '✓',
      panel: 'border-emerald-200 bg-emerald-50',
      iconStyle: 'bg-emerald-100 text-emerald-700',
      title: 'Tudo certo',
    },
    error: {
      icon: '!',
      panel: 'border-rose-200 bg-rose-50',
      iconStyle: 'bg-rose-100 text-rose-700',
      title: 'Não foi possível concluir',
    },
    server: {
      icon: '!',
      panel: 'border-slate-200 bg-slate-100',
      iconStyle: 'bg-slate-200 text-slate-700',
      title: 'Serviço indisponível',
    },
  }[notice.kind];

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        aria-labelledby="feedback-title"
        aria-modal="true"
        className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl ${styles.panel}`}
        role="dialog"
      >
        <div className="flex items-start gap-4">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl font-bold ${styles.iconStyle}`}>
            {styles.icon}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-slate-900" id="feedback-title">{styles.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{notice.message}</p>
          </div>
          <button aria-label="Fechar mensagem" className="icon-button" onClick={onClose} type="button">×</button>
        </div>
        <button className="primary-button mt-6 w-full" onClick={onClose} type="button">Entendi</button>
      </section>
    </div>
  );
}

function PageHeader({ role, onLogout }) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-slate-200/80 bg-white/80 px-5 py-4 backdrop-blur sm:px-8">
      <Brand compact />
      <div className="flex items-center gap-3">
        <span className="hidden rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold capitalize text-slate-600 sm:inline-flex">
          {role === 'adm' ? 'Administrador' : 'Usuário'}
        </span>
        <button className="secondary-button !px-4 !py-2" onClick={onLogout} type="button">Sair</button>
      </div>
    </header>
  );
}

function LoginScreen({ onLogin }) {
  const [nome, setNome] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await apiRequest('/login', {
        method: 'POST',
        body: { nome: nome.trim(), senha },
      });
      onLogin(response.data.tipo_usuario);
    } catch (error) {
      const feedback = getFeedback(error);
      setNotice(feedback);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-xl shadow-slate-200/70 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="login-aside relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
          <div className="relative z-10"><Brand /></div>
          <div className="relative z-10 max-w-md">
            <span className="mb-5 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-white/90">
              SUPORTE MAIS SIMPLES
            </span>
            <h1 className="text-4xl font-bold leading-tight tracking-tight">Seu atendimento começa por aqui.</h1>
            <p className="mt-5 text-base leading-7 text-indigo-100">
              Registre um problema e acompanhe a prioridade do seu chamado em um só lugar.
            </p>
          </div>
          <p className="relative z-10 text-xs text-indigo-200">Atendimento organizado, do primeiro relato à resolução.</p>
          <div aria-hidden="true" className="login-orb login-orb-one" />
          <div aria-hidden="true" className="login-orb login-orb-two" />
        </section>

        <section className="flex min-h-[560px] flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
          <div className="mb-10 lg:hidden"><Brand /></div>
          <div className="mb-8">
            <p className="text-sm font-semibold text-indigo-600">BEM-VINDO(A)</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Entre na sua conta</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Use seu nome de usuário e senha para continuar.</p>
          </div>

          {loading ? (
            <Spinner label="Autenticando..." />
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit}>
              <label className="form-label">
                Nome
                <input
                  autoComplete="username"
                  className="form-input mt-2"
                  onChange={(event) => setNome(event.target.value)}
                  placeholder="Digite seu nome"
                  required
                  value={nome}
                />
              </label>
              <label className="form-label">
                Senha
                <input
                  autoComplete="current-password"
                  className="form-input mt-2"
                  onChange={(event) => setSenha(event.target.value)}
                  placeholder="Digite sua senha"
                  required
                  type="password"
                  value={senha}
                />
              </label>
              <button className="primary-button w-full" disabled={loading} type="submit">Entrar</button>
            </form>
          )}

          <p className="mt-8 text-center text-xs leading-5 text-slate-400">
            Acesse com as credenciais fornecidas pela sua equipe.
          </p>
        </section>
      </div>
      <FeedbackModal notice={notice} onClose={() => setNotice(null)} />
    </main>
  );
}

function CommonScreen({ role, onLogout }) {
  const [descricao, setDescricao] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmedDescription = descricao.trim();
    if (!trimmedDescription) {
      setNotice({ kind: 'error', message: 'Descreva o problema antes de cadastrar o chamado.' });
      return;
    }

    setLoading(true);
    try {
      const response = await apiRequest('/chamados', {
        method: 'POST',
        body: { tipo_usuario: 'comum', descricao: trimmedDescription },
      });
      setNotice({ kind: 'success', message: response.msg });
    } catch (error) {
      setNotice(getFeedback(error));
    } finally {
      setLoading(false);
    }
  }

  function closeNotice() {
    setNotice(null);
    setDescricao('');
  }

  return (
    <div className="min-h-screen">
      <PageHeader onLogout={onLogout} role={role} />
      <main className="mx-auto flex max-w-5xl justify-center px-4 py-12 sm:px-6 sm:py-20">
        <section className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <div className="mb-8">
            <span className="section-icon mb-5 flex h-12 w-12 items-center justify-center rounded-2xl text-xl">✦</span>
            <p className="text-sm font-semibold text-indigo-600">NOVO CHAMADO</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Insira seu problema:</h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Conte o que aconteceu. A prioridade será analisada automaticamente.
            </p>
          </div>

          {loading ? (
            <Spinner label="Analisando e registrando chamado..." />
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit}>
              <label className="form-label">
                Descrição
                <textarea
                  className="form-input mt-2 min-h-44 resize-y"
                  onChange={(event) => setDescricao(event.target.value)}
                  placeholder="Descreva seu problema"
                  required
                  value={descricao}
                />
              </label>
              <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
                <p className="text-xs leading-5 text-slate-400">Não inclua senhas ou informações confidenciais.</p>
                <button className="primary-button shrink-0" disabled={loading} type="submit">
                  Cadastrar chamado <span aria-hidden="true">→</span>
                </button>
              </div>
            </form>
          )}
        </section>
      </main>
      <FeedbackModal notice={notice} onClose={closeNotice} />
    </div>
  );
}

function SmallModal({ title, children, onClose }) {
  return (
    <div className="modal-backdrop fixed inset-0 z-40 flex items-center justify-center p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        aria-labelledby="form-modal-title"
        aria-modal="true"
        className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
        role="dialog"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900" id="form-modal-title">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">Aplique as opções desejadas e confirme.</p>
          </div>
          <button aria-label="Fechar janela" className="icon-button" onClick={onClose} type="button">×</button>
        </div>
        {children}
      </section>
    </div>
  );
}

function SelectField({ label, value, options, onChange }) {
  return (
    <label className="form-label">
      {label}
      <select className="form-input mt-2" onChange={(event) => onChange(event.target.value)} value={value}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}

function AdminScreen({ role, onLogout }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [editTicket, setEditTicket] = useState(null);
  const [filters, setFilters] = useState({ status: '', nivel_prioridade: '' });
  const [draftFilters, setDraftFilters] = useState({ status: '', nivel_prioridade: '' });
  const [editValues, setEditValues] = useState({ status: '', nivel_prioridade: '' });

  async function loadTickets(nextFilters = filters) {
    setLoading(true);
    setLoadError(false);
    const query = new URLSearchParams();
    if (nextFilters.status) query.set('status', nextFilters.status);
    if (nextFilters.nivel_prioridade) query.set('nivel_prioridade', nextFilters.nivel_prioridade);
    const suffix = query.size ? `?${query.toString()}` : '';

    try {
      const response = await apiRequest(`/chamados${suffix}`, {
        headers: { 'x-tipo-usuario': 'adm' },
      });
      setTickets(response.data);
      setFilters(nextFilters);
    } catch (error) {
      setLoadError(true);
      setNotice(getFeedback(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTickets({ status: '', nivel_prioridade: '' });
  }, []);

  function openFilters() {
    setDraftFilters(filters);
    setFilterOpen(true);
  }

  function openEditor(ticket) {
    setEditTicket(ticket);
    setEditValues({
      status: ticket.status,
      nivel_prioridade: ticket.nivel_prioridade,
    });
  }

  async function saveTicket(event) {
    event.preventDefault();
    if (!editTicket) return;

    const body = { tipo_usuario: 'adm' };
    if (editValues.status !== editTicket.status) body.status = editValues.status;
    if (editValues.nivel_prioridade !== editTicket.nivel_prioridade) {
      body.nivel_prioridade = editValues.nivel_prioridade;
    }
    if (Object.keys(body).length === 1) return;

    setLoading(true);
    try {
      const response = await apiRequest(`/chamados/${editTicket.id}`, {
        method: 'PATCH',
        body,
      });
      setTickets((current) => current.flatMap((ticket) => {
        if (ticket.id !== response.data.id) return [ticket];
        const matchesStatus = !filters.status || response.data.status === filters.status;
        const matchesPriority = !filters.nivel_prioridade
          || response.data.nivel_prioridade === filters.nivel_prioridade;
        return matchesStatus && matchesPriority ? [response.data] : [];
      }));
      setEditTicket(null);
      setNotice({ kind: 'success', message: response.msg });
    } catch (error) {
      setNotice(getFeedback(error));
    } finally {
      setLoading(false);
    }
  }

  const changedEdit = editTicket && (
    editValues.status !== editTicket.status
    || editValues.nivel_prioridade !== editTicket.nivel_prioridade
  );

  return (
    <div className="min-h-screen">
      <PageHeader onLogout={onLogout} role={role} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-indigo-600">PAINEL DE ATENDIMENTO</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Chamados</h1>
            <p className="mt-2 text-sm text-slate-500">Acompanhe e atualize as solicitações de suporte.</p>
          </div>
          <button
            className="secondary-button self-start sm:self-auto"
            disabled={loading}
            onClick={openFilters}
            type="button"
          >
            <span aria-hidden="true">☷</span> Filtrar
          </button>
        </div>

        {loading ? (
          <section className="rounded-3xl border border-slate-200 bg-white py-14 shadow-sm">
            <Spinner label="Carregando..." />
          </section>
        ) : loadError ? (
          <section className="rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
            <h2 className="text-lg font-bold text-slate-800">Não foi possível carregar os chamados</h2>
            <p className="mt-2 text-sm text-slate-500">Tente atualizar a lista novamente.</p>
            <button
              className="secondary-button mt-5"
              disabled={loading}
              onClick={() => void loadTickets()}
              type="button"
            >
              Tentar novamente
            </button>
          </section>
        ) : tickets.length === 0 ? (
          <section className="empty-state rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-400" aria-hidden="true">⌕</span>
            <h2 className="mt-5 text-lg font-bold text-slate-800">Sem chamados salvos</h2>
            <p className="mt-2 text-sm text-slate-500">Novos chamados aparecerão aqui.</p>
          </section>
        ) : (
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
              <p className="text-sm font-semibold text-slate-700">
                {tickets.length} {tickets.length === 1 ? 'chamado' : 'chamados'}
              </p>
              {(filters.status || filters.nivel_prioridade) && (
                <button
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  disabled={loading}
                  onClick={() => void loadTickets({ status: '', nivel_prioridade: '' })}
                  type="button"
                >
                  Limpar filtros
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="ticket-table w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Descrição</th>
                    <th>Nível de Prioridade</th>
                    <th>Status</th>
                    <th><span className="sr-only">Ação</span></th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((ticket) => (
                    <tr
                      aria-label={`Editar chamado ${ticket.id}`}
                      className="cursor-pointer transition-colors hover:bg-indigo-50/50 focus:bg-indigo-50/50 focus:outline-none"
                      key={ticket.id}
                      onClick={() => openEditor(ticket)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          openEditor(ticket);
                        }
                      }}
                      tabIndex={0}
                    >
                      <td><span className="font-semibold text-slate-500">#{ticket.id}</span></td>
                      <td><span className="line-clamp-2 max-w-xl text-sm font-medium text-slate-800">{ticket.descricao}</span></td>
                      <td><PriorityBadge value={ticket.nivel_prioridade} /></td>
                      <td><StatusBadge value={ticket.status} /></td>
                      <td><span className="text-lg text-slate-400" aria-hidden="true">›</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400 sm:px-6">
              Selecione uma linha para editar o chamado.
            </p>
          </section>
        )}
      </main>

      {filterOpen && (
        <SmallModal title="Filtrar chamados" onClose={() => setFilterOpen(false)}>
          <form className="space-y-5" onSubmit={(event) => {
            event.preventDefault();
            setFilterOpen(false);
            void loadTickets(draftFilters);
          }}>
            <SelectField
              label="Status"
              onChange={(status) => setDraftFilters((current) => ({ ...current, status }))}
              options={[
                { value: '', label: 'Todos' },
                ...STATUSES.map((status) => ({ value: status, label: status })),
              ]}
              value={draftFilters.status}
            />
            <SelectField
              label="Nível de prioridade"
              onChange={(nivel_prioridade) => setDraftFilters((current) => ({ ...current, nivel_prioridade }))}
              options={[
                { value: '', label: 'Todos' },
                ...PRIORITIES.map((priority) => ({ value: priority, label: priority })),
              ]}
              value={draftFilters.nivel_prioridade}
            />
            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
              <button className="secondary-button" onClick={() => setFilterOpen(false)} type="button">Cancelar</button>
              <button className="primary-button" disabled={loading} type="submit">Aplicar filtros</button>
            </div>
          </form>
        </SmallModal>
      )}

      {editTicket && (
        <SmallModal title={`Editar chamado #${editTicket.id}`} onClose={() => setEditTicket(null)}>
          <p className="mb-5 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">{editTicket.descricao}</p>
          <form className="space-y-5" onSubmit={saveTicket}>
            <SelectField
              label="Status"
              onChange={(status) => setEditValues((current) => ({ ...current, status }))}
              options={STATUSES.map((status) => ({ value: status, label: status }))}
              value={editValues.status}
            />
            <SelectField
              label="Nível de prioridade"
              onChange={(nivel_prioridade) => setEditValues((current) => ({ ...current, nivel_prioridade }))}
              options={PRIORITIES.map((priority) => ({ value: priority, label: priority }))}
              value={editValues.nivel_prioridade}
            />
            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
              <button className="secondary-button" disabled={loading} onClick={() => setEditTicket(null)} type="button">Cancelar</button>
              <button className="primary-button" disabled={loading || !changedEdit} type="submit">
                {loading ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </div>
          </form>
        </SmallModal>
      )}

      <FeedbackModal notice={notice} onClose={() => setNotice(null)} />
    </div>
  );
}

export default function App() {
  const [role, setRole] = useState(getStoredUserType);

  function handleLogin(userType) {
    if (!USER_TYPES.has(userType)) {
      throw new ApiError(500, 'Não foi possível identificar o perfil do usuário.');
    }
    window.localStorage.setItem('tipo_usuario', userType);
    setRole(userType);
  }

  function handleLogout() {
    window.localStorage.removeItem('tipo_usuario');
    setRole(null);
  }

  if (role === 'comum') return <CommonScreen onLogout={handleLogout} role={role} />;
  if (role === 'adm') return <AdminScreen onLogout={handleLogout} role={role} />;
  return <LoginScreen onLogin={handleLogin} />;
}

function PriorityBadge({ value }) {
  const styles = {
    BAIXO: 'bg-sky-50 text-sky-700 ring-sky-200',
    MEDIO: 'bg-amber-50 text-amber-700 ring-amber-200',
    ALTO: 'bg-rose-50 text-rose-700 ring-rose-200',
    PENDENTE: 'bg-slate-100 text-slate-600 ring-slate-200',
  }[value];

  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles}`}>{value}</span>;
}

function StatusBadge({ value }) {
  const styles = value === 'RESOLVIDO'
    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
    : 'bg-violet-50 text-violet-700 ring-violet-200';

  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles}`}>{value}</span>;
}
