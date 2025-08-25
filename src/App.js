import React, { useEffect, useMemo, useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

function App() {
  const [showPopup, setShowPopup] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(13);
  const [showWelcome, setShowWelcome] = useState(true);
  const [age, setAge] = useState(17);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [streetNumber, setStreetNumber] = useState(1);
  const [isTermsSlowEnabled, setIsTermsSlowEnabled] = useState(false);
  const [termsProgress, setTermsProgress] = useState(0);
  const [checks, setChecks] = useState({});
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formOpinion, setFormOpinion] = useState('');
  const [formInterest, setFormInterest] = useState(false);
  const [formErrors, setFormErrors] = useState({ name: '', email: '' });
  // Estados para mais padrões ruins
  const [adsEnabled, setAdsEnabled] = useState(true);
  const [forceAdVisible, setForceAdVisible] = useState(false);
  const [mustAgreeHidden, setMustAgreeHidden] = useState(false);
  const [hiddenAgreeError, setHiddenAgreeError] = useState('');
  const [plan, setPlan] = useState('');
  const [isNeverLoading, setIsNeverLoading] = useState(false);
  const [captchaValue, setCaptchaValue] = useState('');
  const [captchaSecret, setCaptchaSecret] = useState(() => Math.random().toString(36).slice(2, 6).toUpperCase());
  const [captchaTricksUsed, setCaptchaTricksUsed] = useState(0); // troca ao digitar 3 chars nas 2 primeiras vezes
  const [captchaValid, setCaptchaValid] = useState(false);
  // Interações extras
  const [runawayPos, setRunawayPos] = useState({ x: 10, y: 10 });
  const [runawayAttempts, setRunawayAttempts] = useState(0);
  const [fakeProgress, setFakeProgress] = useState(3);
  const [fakeUp, setFakeUp] = useState(true);
  const [toastVisible, setToastVisible] = useState(false);

  const checklist = useMemo(
    () => [
      {
        id: 'contrast',
        title: 'Cores contrastantes exageradas',
        desc:
          'Tons vibrantes com contraste abaixo de 2.7:1 — fadiga visual garantida.'
      },
      {
        id: 'ambiguous',
        title: 'Botões e links ambíguos',
        desc:
          'Botão “NO” em verde, link “click HERE to GO” parcialmente clicável.'
      },
      {
        id: 'forms',
        title: 'Formulários tortuosos',
        desc:
          'Idade com seletor chato e número da rua só com setas up/down.'
      },
      {
        id: 'popups',
        title: 'Pop-ups intrusivos e timers',
        desc:
          'Cronômetro ansioso e modal difícil de fechar para aumentar a tensão.'
      },
      {
        id: 'community',
        title: 'Feedback comunitário “adorou”',
        desc:
          '“Worst-practice UI… alguns veem como um jogo para completar.”'
      },
      {
        id: 'intent',
        title: 'Intenção satírica',
        desc:
          'Criado para mostrar erros de UX com humor (e frustração).'
      }
    ],
    []
  );

  useEffect(() => {
    if (!showPopup) return;
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, showPopup]);

  useEffect(() => {
    // Simula “rolagem lenta” dos termos: progresso cresce devagar antes de liberar
    if (isTermsSlowEnabled) return;
    const interval = setInterval(() => {
      setTermsProgress((p) => {
        const next = Math.min(100, p + 1);
        if (next === 100) {
          clearInterval(interval);
          setIsTermsSlowEnabled(true);
        }
        return next;
      });
    }, 120);
    return () => clearInterval(interval);
  }, [isTermsSlowEnabled]);

  function toggleCheck(id) {
    setChecks((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleAmbiguousPrimary() {
    // Botão “NO” faz algo positivo; confuso por definição
    alert('Parabéns! Você clicou em “NO” (verde) que significa “SIM”.');
  }

  function handleClickBait(e) {
    e.preventDefault();
    alert('O link “click” não leva a lugar nenhum. Surpresa!');
  }

  function nudgeStreet(delta) {
    setStreetNumber((n) => Math.max(1, Math.min(9999, n + delta)));
  }

  function generateCaptcha() {
    const next = Math.random().toString(36).slice(2, 6).toUpperCase();
    setCaptchaSecret(next);
  }

  // Barra de progresso 99% ↔ 3%
  useEffect(() => {
    const t = setInterval(() => {
      setFakeProgress((p) => {
        if (fakeUp) return 99;
        return 3;
      });
      setFakeUp((u) => !u);
    }, 1400);
    return () => clearInterval(t);
  }, [fakeUp]);

  function moveRunaway(ref) {
    const containerWidth = 320; // aprox max-w-sm
    const containerHeight = 140; // área do playground
    const btnWidth = 96;
    const btnHeight = 36;
    const maxX = Math.max(0, containerWidth - btnWidth);
    const maxY = Math.max(0, containerHeight - btnHeight);
    const x = Math.floor(Math.random() * maxX);
    const y = Math.floor(Math.random() * maxY);
    setRunawayPos({ x, y });
    setRunawayAttempts((n) => n + 1);
  }

  // Anúncio forçado no centro a cada 10s (não respeita desativação de anúncios)
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (!showWelcome && !showFeedbackForm) {
        setForceAdVisible(true);
      }
    }, 10000);
    return () => clearInterval(intervalId);
  }, [showWelcome, showFeedbackForm]);

  // Ao entrar na tela de pós-atividade, esconde e desativa anúncios
  useEffect(() => {
    if (showFeedbackForm) {
      setForceAdVisible(false);
      setAdsEnabled(false);
    }
  }, [showFeedbackForm]);

  const derivedAge = useMemo(() => {
    if (!dateOfBirth) return null;
    const dob = new Date(dateOfBirth);
    if (isNaN(dob)) return null;
    const today = new Date();
    let years = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      years -= 1;
    }
    if (years < 0) return null;
    return years;
  }, [dateOfBirth]);

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#00ff88] via-[#00d5ff] to-[#ff00aa] text-[#0b0b0b]">
      {showWelcome ? (
        <main className="mx-auto max-w-sm p-4">
          <header className="flex items-center justify-between py-2">
            <h1 className="text-xl font-extrabold tracking-tight uppercase">
              Como não fazer um site
            </h1>
          </header>
          <section className="mt-4 rounded-md border-4 border-dashed border-[#ff0000] bg-white/80 p-4">
            <h2 className="text-lg font-black uppercase text-[#ff0000]">Bem-vindo!</h2>
            <p className="mt-2 text-sm">
              Este laboratório mostra <span className="font-bold">como NÃO</span> fazer um site.
              Abaixo, algumas “péssimas ideias” que você verá na prática:
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
              <li>Cores gritantes com contraste sofrível.</li>
              <li>Botões e links ambíguos que confundem.</li>
              <li>Formulários cansativos e difíceis em mobile.</li>
              <li>Pop-ups intrusivos e cronômetros ansiosos.</li>
              <li>Mensagens vagas e ausência de ajuda.</li>
            </ul>
            <button
              type="button"
              onClick={() => setShowWelcome(false)}
              className="mt-4 w-full rounded bg-[#22bb33] px-4 py-3 text-sm font-black text-white shadow-[0_0_0_3px_#0000ff]"
            >
              Começar (NO)
            </button>
          </section>
        </main>
      ) : showFeedbackForm ? (
        <main className="mx-auto max-w-sm p-4">
          <header className="flex items-center justify-between py-2">
            <h1 className="text-xl font-extrabold tracking-tight uppercase">
              Como não fazer um site
            </h1>
          </header>
          <section className="mt-2 rounded-md border-4 border-dashed border-[#ff0000] bg-white p-3">
            <h2 className="mb-2 text-base font-bold uppercase text-[#ff0000]">Formulário pós-atividade</h2>
            <p className="text-sm">Conte para nós como foi a experiência.</p>

            <form
              className="mt-3 space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const errors = { name: '', email: '' };
                if (!formName.trim()) errors.name = 'Nome é obrigatório.';
                const emailOk = /.+@.+\..+/.test(formEmail);
                if (!emailOk) errors.email = 'E-mail inválido.';
                setFormErrors(errors);
                if (errors.name || errors.email) return;

                try {
                  const selectedErrors = Object.entries(checks)
                    .filter(([, v]) => !!v)
                    .map(([k]) => k);

                  await addDoc(collection(db, 'feedbacks'), {
                    user: {
                      name: formName.trim(),
                      email: formEmail.trim(),
                      opinion: formOpinion.trim(),
                      wantsCourse: formInterest,
                    },
                    address: {
                      streetNumber,
                    },
                    session: {
                      age,
                      dateOfBirth,
                    },
                    badUx: {
                      checkedItems: selectedErrors,
                    },
                    createdAt: serverTimestamp(),
                  });
                  alert('Obrigado! Resposta salva no Firebase.');
                  setFormName('');
                  setFormEmail('');
                  setFormOpinion('');
                  setFormInterest(false);
                } catch (err) {
                  console.error(err);
                  alert('Falha ao salvar no Firebase. Verifique as credenciais.');
                }
              }}
            >
              <div>
                <label className="block text-xs font-bold">Nome</label>
                <input
                  type="text"
                  className="mt-1 w-full rounded border border-black bg-white p-2 text-sm"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Seu nome"
                />
                {formErrors.name && (
                  <p className="mt-1 text-[11px] text-[#ff0000]">{formErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold">E-mail</label>
                <input
                  type="email"
                  className="mt-1 w-full rounded border border-black bg-white p-2 text-sm"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                />
                {formErrors.email && (
                  <p className="mt-1 text-[11px] text-[#ff0000]">{formErrors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold">O que achou da atividade?</label>
                <textarea
                  className="mt-1 w-full rounded border border-black bg-white p-2 text-sm"
                  rows={4}
                  value={formOpinion}
                  onChange={(e) => setFormOpinion(e.target.value)}
                  placeholder="Compartilhe sua opinião"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="interest"
                  type="checkbox"
                  className="h-4 w-4 border border-black"
                  checked={formInterest}
                  onChange={(e) => setFormInterest(e.target.checked)}
                />
                <label htmlFor="interest" className="text-sm">
                  Tenho interesse em fazer um curso de programação
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 rounded bg-[#22bb33] px-3 py-2 text-sm font-black text-white"
                >
                  Enviar
                </button>
                <button
                  type="button"
                  onClick={() => setShowFeedbackForm(false)}
                  className="flex-1 rounded bg-[#ff4444] px-3 py-2 text-sm font-black text-white"
                >
                  Voltar
                </button>
              </div>
            </form>
          </section>
        </main>
      ) : (
        <main className="mx-auto max-w-sm p-4">
        <header className="flex items-center justify-between py-2">
          <h1 className="text-xl font-extrabold tracking-tight uppercase">
            Como não fazer um site
          </h1>
          <button
            onClick={handleAmbiguousPrimary}
            className="rounded px-3 py-1 text-sm font-black text-white bg-green-500 hover:bg-green-400 active:bg-green-600 shadow-[0_0_0_3px_#ff0000]"
            aria-label="NO (na verdade sim)"
          >
            NO
          </button>
        </header>

        <section className="mt-2 rounded-md border-4 border-dashed border-[#ff0000] bg-white/70 p-3">
          <h2 className="mb-2 text-base font-bold uppercase text-[#ff0000]">
            Checklist de más práticas (mobile)
          </h2>

          <ul className="space-y-2">
            {checklist.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-2 rounded-md bg-[#ffff00]/70 p-2 shadow-[inset_0_0_0_2px_#0000ff]"
              >
                <button
                  onClick={() => toggleCheck(item.id)}
                  className={`mt-0.5 h-4 w-4 shrink-0 border-2 ${
                    checks[item.id]
                      ? 'bg-[#00ff00] border-[#00ff00]'
                      : 'bg-white border-black'
                  }`}
                  aria-pressed={!!checks[item.id]}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold">{item.title}</p>
                  <p className="text-[11px] leading-snug opacity-80">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-4 rounded-md border-2 border-black bg-white p-3">
          <h3 className="mb-2 text-sm font-bold uppercase">Exemplos interativos “ruins”</h3>

          <div className="mb-3 rounded border border-[#0000ff] bg-[#e0f7ff] p-2">
            <label className="block text-xs font-bold">Idade</label>
            <div className="mt-2">
              <input
                type="range"
                min={0}
                max={200}
                value={age}
                onChange={(e) => setAge(Number(e.target.value || 0))}
                className="w-full accent-[#ff0000]"
              />
            </div>
            {dateOfBirth && derivedAge !== null && (
              <p className={`mt-1 text-[11px] ${derivedAge !== age ? 'text-[#ff0000]' : 'text-[#00aa00]'}`}>
                {derivedAge !== age ? 'A idade não confere com a data de nascimento.' : 'Idade confere com a data de nascimento.'}
              </p>
            )}
          </div>

          <div className="mb-3 rounded border border-[#6b21a8] bg-[#f3e8ff] p-2">
            <label className="block text-xs font-bold">Data de nascimento</label>
            <input
              type="date"
              className="mt-1 w-full rounded border border-black bg-white p-2 text-sm"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
            />
            {dateOfBirth && (
              <p className={`mt-1 text-[11px] ${derivedAge === null ? 'text-[#ff0000]' : 'opacity-70'}`}>
                {derivedAge === null
                  ? 'Data inválida.'
                  : `Idade calculada: ${derivedAge} anos.`}
              </p>
            )}
          </div>

          <div className="mb-3 rounded border border-[#ff00aa] bg-[#fff0f7] p-2">
            <label className="block text-xs font-bold">Número da rua</label>
            <div className="mt-1 flex items-center gap-2">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => nudgeStreet(-1)}
                  className="rounded bg-black px-2 py-2 text-[10px] font-extrabold text-white"
                  aria-label="Diminuir número"
                >
                  ↓
                </button>
                <button
                  onClick={() => nudgeStreet(1)}
                  className="rounded bg-black px-2 py-2 text-[10px] font-extrabold text-white"
                  aria-label="Aumentar número"
                >
                  ↑
                </button>
              </div>
              <input
                type="text"
                readOnly
                className="w-full rounded border border-black bg-[#ffffe0] p-2 text-center tracking-widest"
                value={String(streetNumber).padStart(4, '0')}
              />
            </div>
            <p className="mt-1 text-[11px] opacity-70">Somente setas. Boa sorte.</p>
          </div>

          <div className="mb-3 rounded border border-[#00aa00] bg-[#ecfdf5] p-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold">Anúncios invasivos</label>
              <button
                type="button"
                onClick={() => setAdsEnabled((v) => !v)}
                className="rounded bg-[#00aa00] px-2 py-1 text-[10px] font-black text-white"
              >
                {adsEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <p className="mt-1 text-[11px] opacity-70">Ative para bloquear a tela com banners.</p>
          </div>

          <div className="mb-3 rounded border border-[#fde047] bg-[#fffbeb] p-2">
            <label className="block text-xs font-bold">Aceite obrigatório “escondido”</label>
            <div className="mt-1 flex items-center gap-2">
              <input
                id="hiddenAgree"
                type="checkbox"
                checked={mustAgreeHidden}
                onChange={(e) => {
                  setMustAgreeHidden(e.target.checked);
                  if (e.target.checked) setHiddenAgreeError('');
                }}
                className="h-4 w-4 border border-black"
              />
              <label htmlFor="hiddenAgree" className="text-sm opacity-50">Eu li algo invisível</label>
            </div>
            {hiddenAgreeError && (
              <p className="mt-1 text-[11px] text-[#ff0000]">{hiddenAgreeError}</p>
            )}
          </div>

          <div className="mb-3 rounded border-4 border-[#ff00aa] bg-[#e0f2fe] p-1">
            <label className="block text-[10px] font-black uppercase tracking-wider">Planos (rádios conflitantes)</label>
            <div className="mt-1 grid grid-cols-3 gap-0">
              {['Enterprise','Trial','Basic','Mega','Free','Starter','Ultra','Pro','Gold','Bronze','Silver','Diamond','Alpha','Beta'].map((p, i) => (
                <label
                  key={p}
                  className={`m-[-4px] flex items-center gap-1 border ${i % 2 === 0 ? 'border-[#ff0000] bg-[#ffff00]' : 'border-[#0000ff] bg-[#ffccff]'} ${i % 3 === 0 ? 'rotate-1' : i % 3 === 1 ? '-rotate-1' : ''} ${i % 4 === 0 ? 'text-[10px]' : i % 4 === 1 ? 'text-base' : 'text-xs'} px-1 py-1`}
                >
                  <input
                    type="radio"
                    name={p}
                    value={p}
                    checked={plan === p}
                    onChange={() => setPlan(p)}
                  />
                  <span className="truncate max-w-[60px]">{p}</span>
                </label>
              ))}
            </div>
            <p className="mt-1 text-[10px] italic text-[#444]">Ordem aleatória, tamanhos incoerentes e grupos conflitantes — divirta-se.</p>
          </div>

          <div className="mb-3 rounded border border-[#f97316] bg-[#fff7ed] p-2">
            <label className="block text-xs font-bold">Botão que nunca termina</label>
            <button
              type="button"
              onClick={() => setIsNeverLoading(true)}
              disabled={isNeverLoading}
              className={`mt-1 w-full rounded px-3 py-2 text-sm font-bold text-white ${isNeverLoading ? 'bg-[#f97316]/60 cursor-wait' : 'bg-[#f97316]'}`}
            >
              {isNeverLoading ? 'Carregando… 99%' : 'Enviar agora'}
            </button>
            {isNeverLoading && (
              <p className="mt-1 text-[11px] opacity-70">Por favor, aguarde indefinidamente.</p>
            )}
          </div>

          <div className="mb-3 rounded border-4 border-[#00ff00] bg-[#f0fff4] p-1">
            <label className="block text-[10px] font-black uppercase">Botão fujão</label>
            <div className="relative mt-1 h-[140px] w-full overflow-hidden border border-black bg-white">
              <button
                type="button"
                onMouseEnter={moveRunaway}
                onTouchStart={moveRunaway}
                style={{ position: 'absolute', left: runawayPos.x, top: runawayPos.y }}
                className="rounded bg-[#10b981] px-3 py-2 text-[12px] font-black text-white"
                onClick={() => setToastVisible(true)}
              >
                Clique aqui
              </button>
            </div>
            <p className="mt-1 text-[10px] opacity-70">Tentativas: {runawayAttempts}</p>
          </div>

          <div className="mb-3 rounded border-4 border-[#ff0000] bg-[#fff1f2] p-2">
            <label className="block text-[10px] font-black uppercase">Barra de progresso*</label>
            <div className="mt-1 h-3 w-full overflow-hidden rounded border border-black bg-white">
              <div className="h-full bg-[#ef4444] transition-all" style={{ width: `${fakeProgress}%` }} />
            </div>
            <p className="mt-1 text-[10px]">Concluído: {fakeProgress}%*</p>
            <p className="text-[10px] opacity-60">*valores podem oscilar sem motivo aparente.</p>
          </div>

          <div className="mb-3 rounded border border-[#ef4444] bg-[#fef2f2] p-2">
            <label className="block text-xs font-bold">CAPTCHA impossível</label>
            <p className="mt-1 text-[11px]">Digite a sequência: <span className="font-mono font-bold">{captchaSecret}</span></p>
            <input
              type="text"
              className="mt-1 w-full rounded border border-black bg-white p-2 text-sm"
              value={captchaValue}
              onChange={(e) => {
                const val = e.target.value.toUpperCase();
                // Se atingir 3 caracteres e ainda não fizemos 2 trocas, trocamos o captcha e limpamos
                if (val.length === 3 && captchaTricksUsed < 2) {
                  setCaptchaTricksUsed((n) => n + 1);
                  generateCaptcha();
                  setCaptchaValue('');
                  setCaptchaValid(false);
                  return;
                }
                setCaptchaValue(val);
                setCaptchaValid(val === captchaSecret);
              }}
              placeholder="Ex: ABCD"
              maxLength={4}
            />
            {!captchaValid && captchaValue && (
              <p className="mt-1 text-[11px] text-[#ff0000]">Valor incorreto.</p>
            )}
            {captchaTricksUsed < 2 && (
              <p className="mt-1 text-[11px] opacity-70">(algo mudou enquanto você digitava…)</p>
            )}
          </div>
          <p className="text-sm">
            Tente{' '}
            <button type="button" onClick={handleClickBait} className="underline text-[#00aa00]">
              click
            </button>{' '}
            HERE to GO to the next page.
          </p>

          <div className="mt-3">
            <label className="block text-xs font-bold">Termos e condições (rolagem “lenta”)</label>
            <div className="relative mt-1 h-24 overflow-y-auto rounded border border-black bg-white p-2 text-[11px] leading-4">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-white/80" />
              <p>
                Aceitar estes termos exige que o contador termine. Enquanto isso,
                sinta o suspense e a ansiedade de não poder prosseguir. Lorem ipsum dolor sit amet,
                consectetur adipiscing elit. Proin id nibh sed nulla fermentum cursus. Donec ac
                elit id arcu tincidunt iaculis. Integer porttitor, sapien non congue posuere,
                eros justo dictum dui, ut pretium erat arcu vitae nisl. (conteúdo repetido)
              </p>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded bg-[#ddd]">
                <div
                  className="h-full bg-[#ff0000] transition-all"
                  style={{ width: `${termsProgress}%` }}
                />
              </div>
              <span className="text-[11px] font-mono">{termsProgress}%</span>
            </div>
            <button
              disabled={!isTermsSlowEnabled}
              onClick={() => {
                if (!captchaValid) {
                  alert('Você precisa preencher o CAPTCHA corretamente para continuar.');
                  return;
                }
                setShowFeedbackForm(true);
              }}
              className={`mt-2 w-full rounded px-3 py-2 text-sm font-bold text-white ${
                isTermsSlowEnabled ? 'bg-[#ff0000]' : 'bg-[#ff0000]/50 cursor-wait'
              }`}
            >
              Aceito (quando liberar)
            </button>
          </div>
        </section>
      </main>
      )}

      {showPopup && !showWelcome && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50">
          <div className="relative w-[92%] max-w-sm rounded-md border-4 border-[#00ff00] bg-white p-3 shadow-2xl">
            <button
              onClick={() => setShowPopup(false)}
              className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-[#cccccc] text-[10px] font-bold leading-5 text-black hover:bg-[#bbbbbb]"
              title="Fechar? Será que fecha?"
            >
              x
            </button>
            <h4 className="mb-1 text-base font-extrabold uppercase text-[#00aa00]">
              Oferta imperdível!
            </h4>
            <p className="text-[12px]">
              Você tem{' '}
              <span className="font-black text-[#ff0000]">{secondsLeft}s</span>{' '}
              para aceitar cookies, notificações, newsletter e SMS promocional.
            </p>
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => alert('Aceitou tudo sem ler. Ótima escolha!')}
                className="flex-1 rounded bg-[#22bb33] px-3 py-2 text-sm font-black text-white"
              >
                YES
              </button>
              <button
                onClick={() => alert('Não é possível recusar neste momento. Tente novamente.')} 
                className="flex-1 rounded bg-[#ff4444] px-3 py-2 text-sm font-black text-white"
              >
                NO
              </button>
            </div>
          </div>
        </div>
      )}

      {adsEnabled && !showWelcome && (
        <div className="pointer-events-auto fixed bottom-3 left-1/2 z-40 w-[95%] -translate-x-1/2 rounded-md border-4 border-[#00aa00] bg-white p-3 shadow-xl">
          <div className="flex items-start gap-2">
            <div className="h-10 w-10 shrink-0 rounded bg-[#00aa00]/20" />
            <div className="min-w-0">
              <p className="text-sm font-bold">Anúncio Premium</p>
              <p className="text-[11px] opacity-80">Compre agora e ganhe nada! Este banner cobre botões importantes.</p>
            </div>
            <button
              type="button"
              onClick={() => setAdsEnabled(false)}
              className="ml-auto rounded bg-[#00aa00] px-2 py-1 text-[10px] font-black text-white"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {forceAdVisible && !showWelcome && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30">
          <div className="relative w-[92%] max-w-sm rounded-md border-4 border-[#00aa00] bg-white p-4 shadow-2xl">
            <h5 className="text-base font-extrabold text-[#00aa00]">Promoção relâmpago</h5>
            <p className="mt-1 text-sm">Este anúncio aparece a cada 10 segundos. Irresistível, né?</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="flex-1 rounded bg-[#00aa00] px-3 py-2 text-sm font-black text-white"
                onClick={() => setForceAdVisible(false)}
              >
                Comprar
              </button>
              <button
                type="button"
                className="flex-1 rounded bg-[#ff4444] px-3 py-2 text-sm font-black text-white"
                onClick={() => setForceAdVisible(false)}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {toastVisible && (
        <div className="fixed bottom-3 left-1/2 z-50 -translate-x-1/2 space-y-2">
          <div className="rounded bg-[#22c55e] px-3 py-2 text-sm font-bold text-white shadow">Sucesso! Tudo certo.</div>
          <div className="rounded bg-[#ef4444] px-3 py-2 text-sm font-bold text-white shadow">Erro! Nada funcionou.</div>
          <div className="text-center">
            <button
              type="button"
              className="mt-1 rounded bg-black/70 px-2 py-1 text-[10px] font-black text-white"
              onClick={() => setToastVisible(false)}
            >
              Fechar toasts
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
