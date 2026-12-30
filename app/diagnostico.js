// AT WORK · Entrena y descubre qué reforzar.
// Un entrenamiento de opción múltiple con lo que enseña el programa. Cada vez salen preguntas distintas del banco
// (15 por ronda: no repite hasta agotar el tema, vuelve sobre lo que le costó y sube o baja la dificultad; Flor, 30/12). Al final: qué temas reforzar, su clase y más ejercicios.
// Todo queda en el navegador de la alumna.
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const LS = 'atw-entrena-v1';
  const hist = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } };
  const guardar = (o) => { try { localStorage.setItem(LS, JSON.stringify(Object.assign(hist(), o))); } catch (e) {} };
  const mezclar = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const TOTAL = 15;
  // Temas más exigentes: aparecen más cuando le va bien, menos cuando recién arranca.
  const EXIGENTES = ['condicionales', 'pasiva', 'reported', 'relativas', 'modales', 'conectores', 'wordfam'];

  // tema: [nombre, clase del programa, preguntas: [frase, opciones (la primera es la correcta), por qué]]
  let T = {
    tiempos: ['Tiempos verbales', 'M3 · The Verb System (Partes 1 a 4)', [
      ['I ___ in this company since 2021.', ['have worked', 'work', 'am working', 'worked'], 'Desde un momento del pasado hasta hoy: present perfect (have worked).'],
      ['We ___ the report yesterday afternoon.', ['finished', 'have finished', 'finish', 'were finish'], 'Momento terminado del pasado (yesterday): past simple.'],
      ['Sorry, I can\'t talk now. I ___ a presentation.', ['am preparing', 'prepare', 'prepared', 'have prepare'], 'Algo que pasa justo ahora: present continuous.'],
      ['The meeting ___ at 10 every Monday.', ['starts', 'is starting', 'start', 'has started'], 'Rutina u horario fijo: present simple con -s.'],
      ['I ___ you as soon as I get the numbers.', ['will call', 'call', 'am calling', 'called'], 'Una decisión o promesa sobre el futuro: will.'],
      ['When the client called, we ___ the contract.', ['were reviewing', 'reviewed', 'are reviewing', 'have reviewed'], 'Una acción en progreso interrumpida por otra: past continuous.'],
      ['We ___ the launch for next month. It\'s already in the calendar.', ['are planning', 'plan', 'will plan', 'planned'], 'Un plan ya arreglado: present continuous con sentido de futuro.'],
      ['By the end of the year, we ___ three new markets.', ['will have opened', 'will open', 'open', 'have opened'], 'Algo que va a estar terminado antes de un momento futuro: future perfect.']
    ]],
    patterns: ['Verb patterns: to o -ing', 'M3 · Verb Patterns: to or ing?', [
      ['I look forward to ___ from you.', ['hearing', 'hear', 'heard', 'to hear'], 'look forward to + -ing (el to es una preposición).'],
      ['We decided ___ the deadline.', ['to extend', 'extending', 'extend', 'extended'], 'decide + to + verbo.'],
      ['Would you mind ___ the door?', ['closing', 'to close', 'close', 'closed'], 'mind + -ing.'],
      ['She suggested ___ the meeting to Friday.', ['moving', 'to move', 'move', 'moved'], 'suggest + -ing (o suggest that we move…).'],
      ['I need ___ my manager before I confirm.', ['to check with', 'checking with', 'check with', 'checked with'], 'need + to + verbo.'],
      ['They agreed ___ the price.', ['to reduce', 'reducing', 'reduce', 'reduced'], 'agree + to + verbo.'],
      ['I\'m used to ___ in English every day.', ['working', 'work', 'worked', 'to work'], 'be used to + -ing = estar acostumbrada a.'],
      ['We can\'t afford ___ this client.', ['to lose', 'losing', 'lose', 'lost'], 'afford + to + verbo.']
    ]],
    traducir: ['No traducir del español', 'M3 · Stop translating the pattern!', [
      ['Can you ___ how the process works?', ['explain to me', 'explain me', 'explain me about', 'explain about me'], 'explain something to someone: nunca «explain me».'],
      ['We need to ___ the budget in the next meeting.', ['discuss', 'discuss about', 'discuss of', 'discuss on'], 'discuss va sin preposición: discuss the budget.'],
      ['It depends ___ the client\'s answer.', ['on', 'of', 'from', 'in'], 'depend on, no «depend of».'],
      ['I\'m responsible ___ the onboarding process.', ['for', 'of', 'about', 'to'], 'responsible for.'],
      ['We need to ___ progress this quarter.', ['make', 'do', 'take', 'have'], 'make progress, no «do progress».'],
      ['Please ___ me know if you have any questions.', ['let', 'make', 'say', 'tell'], 'let me know = avísame.'],
      ['I ___ a mistake in the last slide.', ['made', 'did', 'had', 'took'], 'make a mistake, no «do a mistake».'],
      ['She is married ___ a colleague from Sales.', ['to', 'with', 'of', 'at'], 'married to, no «married with».']
    ]],
    articulos: ['Artículos y concordancia', 'M3 · Nouns, Articles & Agreement', [
      ['___ is very important in this role.', ['Communication', 'The communication', 'A communication', 'Communicate'], 'Hablando en general, un sustantivo abstracto va sin the.'],
      ['Can you send me ___ information about the project?', ['the', 'an', 'a', 'some an'], 'information es incontable: nunca «an information».'],
      ['The team ___ working on the new version.', ['is', 'are being', 'be', 'were being'], 'the team como unidad: is (en británico también are).'],
      ['We received a lot of ___ from the clients.', ['feedback', 'feedbacks', 'a feedback', 'the feedbacks'], 'feedback es incontable: no lleva -s.'],
      ['She works as ___ engineer.', ['an', 'a', 'the', '—'], 'Profesiones llevan a/an: an engineer.'],
      ['Each of the managers ___ a report.', ['has', 'have', 'are having', 'having'], 'each of … + verbo en singular.'],
      ['I\'ll give you some ___ about the presentation.', ['advice', 'advices', 'an advice', 'advise'], 'advice es incontable; advise es el verbo.'],
      ['The ___ is higher than we expected.', ['cost', 'costs is', 'costes', 'a cost'], 'Sustantivo en singular, verbo en singular.']
    ]],
    comparativos: ['Comparativos y superlativos', 'M3 · Comparatives & Superlatives', [
      ['The new system is ___ than the old one.', ['faster', 'more faster', 'more fast', 'fastest'], 'Una sílaba: -er, sin more.'],
      ['This is ___ option we have.', ['the best', 'the most best', 'the better', 'best'], 'Superlativo irregular: the best.'],
      ['Our costs are higher than ___ 2025.', ['in', 'on', '—', 'at'], 'Comparas el mismo dato en dos años: in 2025.'],
      ['Sales are lower than ___ last month.', ['—', 'in', 'on', 'the'], 'last + período va sin preposición.'],
      ['Delivery is ___ faster now.', ['much', 'very', 'more', 'too'], 'very no va con comparativos: much faster.'],
      ['It isn\'t ___ expensive as we thought.', ['as', 'so much', 'than', 'more'], 'not as … as.'],
      ['We received ___ complaints this year.', ['fewer', 'less', 'lesser', 'more few'], 'Contables (complaints): fewer.'],
      ['This is ___ project I\'ve ever worked on.', ['the most interesting', 'the more interesting', 'most interesting', 'the interestingest'], 'Adjetivo largo: the most + adjetivo.']
    ]],
    preguntas: ['Preguntas y preguntas indirectas', 'M3 · Questions & Indirect Questions', [
      ['Could you tell me where ___?', ['the meeting room is', 'is the meeting room', 'the meeting room it is', 'is it the meeting room'], 'En la pregunta indirecta, el orden es de afirmación: where the room is.'],
      ['___ the client approve the budget?', ['Did', 'Was', 'Has', 'Do'], 'Pasado simple: Did + verbo base.'],
      ['Do you know when ___?', ['the report is due', 'is the report due', 'is due the report', 'due is the report'], 'Orden de afirmación después de do you know.'],
      ['How long ___ you been working here?', ['have', 'are', 'did', 'do'], 'How long have you been + -ing.'],
      ['I was wondering if you ___ help me with this.', ['could', 'can to', 'could to', 'may to'], 'I was wondering if you could… es la forma más amable.'],
      ['What ___ you think about the proposal?', ['do', 'are', 'does', 'is'], 'Present simple: What do you think…?'],
      ['___ is responsible for this account?', ['Who', 'Whom', 'Which', 'What person is'], 'Who como sujeto, sin do.'],
      ['Can you tell me what time ___?', ['the call starts', 'does the call start', 'starts the call', 'the call does start'], 'Indirecta: sin do y con orden de afirmación.']
    ]],
    relativas: ['Relativas y «lo que»', 'M3 · Relative Clauses (Partes 1 y 2)', [
      ['I agree with ___ you said.', ['what', 'that', 'which', '—'], '«lo que» sin nombrar la cosa: what.'],
      ['This is the information ___ I need.', ['that', 'what', 'who', 'where'], 'Hay un sustantivo antes (the information): that.'],
      ['___ matters most is the deadline.', ['What', 'That', 'Which', 'The that'], '«Lo que más importa»: What matters most…'],
      ['The colleague ___ helped me is from Brazil.', ['who', 'which', 'what', 'whose'], 'Personas: who (o that).'],
      ['The things ___ matter most are quality and speed.', ['that', '—', 'what', 'who'], 'that es el sujeto: no se puede omitir.'],
      ['The manager ___ team won the award is my boss.', ['whose', 'who', 'which', 'that his'], 'whose = cuyo.'],
      ['Our strategy is aligned with ___ we discussed.', ['what', 'that', 'which that', '—'], 'Después de with falta «lo que»: what.'],
      ['The report, ___ I sent yesterday, has some errors.', ['which', 'that', 'what', 'who'], 'Información extra entre comas: which (no that).']
    ]],
    modales: ['Modales', 'M3 · Modals: Say How Strong You Mean It', [
      ['You ___ send the report today. The deadline is tomorrow.', ['should', 'must to', 'should to', 'have'], 'Un consejo: should + verbo base.'],
      ['We ___ finish this by Friday. The client requires it.', ['have to', 'should', 'could', 'might'], 'Obligación externa: have to.'],
      ['It ___ rain later, so let\'s meet online.', ['might', 'must', 'should to', 'can to'], 'Posibilidad: might.'],
      ['You ___ wear a suit. The meeting is informal.', ['don\'t have to', 'mustn\'t', 'can\'t', 'shouldn\'t to'], 'No es necesario: don\'t have to (mustn\'t = está prohibido).'],
      ['___ I ask a quick question?', ['Could', 'Must', 'Should to', 'Would to'], 'Pedir permiso con amabilidad: Could I…?'],
      ['She ___ be in a meeting. She isn\'t answering.', ['must', 'should to', 'has', 'can to'], 'Deducción casi segura: must be.'],
      ['We ___ have checked the numbers before sending it.', ['should', 'must', 'could to', 'had'], 'Crítica sobre el pasado: should have + participio.'],
      ['I ___ able to join the call tomorrow.', ['won\'t be', 'can\'t be', 'don\'t can', 'mustn\'t'], 'Futuro de can: will (not) be able to.']
    ]],
    condicionales: ['Condicionales', 'M3 · Conditionals for Real Work Situations', [
      ['If the client ___, we will start next week.', ['agrees', 'will agree', 'agreed', 'would agree'], 'Primer condicional: if + presente, will + verbo.'],
      ['If I ___ more time, I would review it again.', ['had', 'have', 'will have', 'would have'], 'Segundo condicional (hipotético): if + pasado, would.'],
      ['If we ___ earlier, we would have won the contract.', ['had applied', 'applied', 'would apply', 'have applied'], 'Tercer condicional: if + had + participio, would have.'],
      ['If you heat water to 100 °C, it ___.', ['boils', 'will boil', 'would boil', 'boiled'], 'Verdad general: if + presente, presente.'],
      ['I ___ you if I hear anything.', ['will tell', 'would tell', 'tell', 'told'], 'Primer condicional: will + verbo.'],
      ['Unless we reduce costs, we ___ meet the target.', ['won\'t', 'will', 'wouldn\'t', 'don\'t'], 'unless = if not: won\'t.'],
      ['What would you do if you ___ the manager?', ['were', 'are', 'will be', 'had been being'], 'Hipótesis: if I/you were…'],
      ['If I had known about the meeting, I ___.', ['would have come', 'would come', 'will come', 'came'], 'Tercer condicional: would have + participio.']
    ]],
    pasiva: ['Voz pasiva', 'M3 · Passive Voice for Processes & Reporting', [
      ['The report ___ by the finance team every month.', ['is prepared', 'prepares', 'is preparing', 'prepared'], 'Proceso, sin importar quién: is + participio.'],
      ['The contract ___ yesterday.', ['was signed', 'signed', 'has signed', 'is signed'], 'Pasado: was + participio.'],
      ['The new system ___ next quarter.', ['will be launched', 'will launch', 'is launch', 'will launched'], 'Futuro pasivo: will be + participio.'],
      ['The issue ___ already ___.', ['has / been solved', 'has / solved', 'is / solve', 'was / solving'], 'Present perfect pasivo: has been + participio.'],
      ['All the invoices ___ checked before payment.', ['must be', 'must', 'must being', 'must to be'], 'Modal pasivo: must be + participio.'],
      ['The meeting ___ because the CEO was sick.', ['was cancelled', 'cancelled', 'was cancel', 'has cancel'], 'was + participio.'],
      ['It ___ that the market will grow next year.', ['is expected', 'expects', 'is expecting', 'expected is'], 'Pasiva impersonal: It is expected that…'],
      ['The samples ___ to the lab right now.', ['are being sent', 'are sent now', 'are sending', 'being sent'], 'Ahora mismo, pasivo: are being + participio.']
    ]],
    reported: ['Reported speech', 'M3 · Reported Speech & Reporting Information', [
      ['She said she ___ the email.', ['had sent', 'has sent', 'sends', 'have sent'], 'Contar lo que alguien dijo: un paso atrás en el tiempo (sent → had sent).'],
      ['He told ___ that the deadline had changed.', ['us', 'to us', '—', 'for us'], 'tell + persona (told us); say sin persona.'],
      ['The client asked if we ___ deliver on Friday.', ['could', 'can we', 'could we', 'do'], 'Pregunta contada: if + orden de afirmación (we could).'],
      ['My manager asked me ___ the presentation.', ['to update', 'update', 'updating', 'that I update'], 'Pedidos contados: ask someone to + verbo.'],
      ['She said, "I will call you." → She said she ___ call me.', ['would', 'will', 'can', 'is'], 'will pasa a would.'],
      ['He ___ that the results were positive.', ['said', 'told', 'said me', 'told that'], 'say + that (sin persona); tell necesita persona.'],
      ['They asked where ___.', ['the office was', 'was the office', 'is the office', 'the office is it'], 'Pregunta contada: orden de afirmación.'],
      ['She recommended ___ a backup plan.', ['having', 'to have', 'have', 'us have to'], 'recommend + -ing (o recommend that we have).']
    ]],
    wordfam: ['Word families', 'M3 · Word Families & Nominalization', [
      ['We need to make a ___ today.', ['decision', 'decide', 'decisive', 'decided'], 'Después de make a: sustantivo (decision).'],
      ['The ___ of the project depends on the budget.', ['success', 'successful', 'succeed', 'successfully'], 'Después de the: sustantivo.'],
      ['It was a very ___ meeting.', ['productive', 'product', 'production', 'productively'], 'Antes del sustantivo: adjetivo.'],
      ['She explained it very ___.', ['clearly', 'clear', 'clarity', 'clarify'], 'Para describir cómo: adverbio (-ly).'],
      ['We are waiting for their ___.', ['approval', 'approve', 'approved', 'approving'], 'Después de their: sustantivo.'],
      ['The ___ of the new system took two weeks.', ['implementation', 'implement', 'implemented', 'implementing'], 'Nominalización: implement → implementation.'],
      ['This tool will ___ the process.', ['simplify', 'simple', 'simplicity', 'simply'], 'Después de will: verbo.'],
      ['There was a significant ___ in sales.', ['increase', 'increasing', 'increased', 'increasingly'], 'Después de a significant: sustantivo.']
    ]]
  };
  // ---------- Más preguntas: Clarity Bank y errores reales de las alumnas ----------
  const SUMAR = {
    tiempos: [
      ['Elige la frase correcta:', ['I\'ve worked here since 2020.', 'I work here since 2020.', 'I am working here since 2020.', 'I worked here since 2020 and still.'], 'Empezó en el pasado y sigue: present perfect. «I work here since…» es calco del español.'],
      ['Elige la frase correcta:', ['I\'ve been at the company for five years.', 'I have five years in the company.', 'I am in the company since five years.', 'I have five years working in the company since.'], '«Tengo cinco años en la empresa» se dice I\'ve been at the company for five years.'],
      ['I worked there ___ three years.', ['for', 'during', 'since', 'by'], 'Para cuánto tiempo duró: for. «During three years» no funciona.'],
      ['We usually ___ the report on Mondays.', ['send', 'are sending', 'sent', 'have sent'], 'Rutina: present simple.']
    ],
    traducir: [
      ['Elige la frase correcta:', ['Can you explain the process to me?', 'Can you explain me the process?', 'Can you explain to me the process me?', 'Can you explain me about the process?'], 'explain something to someone: nunca «explain me».'],
      ['We need to discuss ___ the budget.', ['—', 'about', 'of', 'on'], 'discuss va sin about.'],
      ['I\'ll ___ the meeting tomorrow.', ['attend', 'attend to', 'assist', 'assist to'], 'Asistir a una reunión = attend (sin to). Assist es ayudar.'],
      ['Elige la frase correcta:', ['I agree with you.', 'I am agree with you.', 'I\'m agree with you.', 'I agree you.'], 'agree es un verbo: I agree, nunca «I am agree».']
    ],
    preguntas: [
      ['Elige la frase correcta:', ['Do you know what time it is?', 'Do you know what time is it?', 'Do you know what is the time it?', 'You know what time is?'], 'Pregunta indirecta: orden de afirmación (what time it is).']
    ],
    relativas: [
      ['That\'s the office ___ I worked for five years.', ['where', 'which', 'that', 'what'], 'Lugar: where.'],
      ['The person ___ I spoke to was very helpful.', ['who', 'which', 'what', 'whose'], 'Persona: who (o that, o nada).'],
      ['Our CEO, ___ joined in 2019, is leaving.', ['who', 'that', 'which', 'what'], 'Información extra sobre una persona entre comas: who (no that).'],
      ['The year ___ we launched the product was 2021.', ['when', 'where', 'which that', 'what'], 'Tiempo: when.']
    ],
    modales: [
      ['They ___ have received the email. I sent it to the wrong address.', ['can\'t', 'mustn\'t', 'shouldn\'t to', 'don\'t'], 'Deducción negativa sobre el pasado: can\'t have + participio.'],
      ['She ___ have forgotten. She\'s usually on time.', ['might', 'must to', 'should to', 'can to'], 'Posibilidad sobre el pasado: might have + participio.'],
      ['You ___ better check with legal first.', ['had', 'would', 'should', 'must'], 'had better + verbo = más te vale.'],
      ['I\'d rather ___ the call tomorrow.', ['have', 'to have', 'having', 'had to'], 'would rather + verbo base.']
    ],
    condicionales: [
      ['If I had accepted that offer, I ___ in London now.', ['would be living', 'would have lived', 'will live', 'lived'], 'Condicional mixto: pasado que afecta el presente.'],
      ['If she were more organized, she ___ the deadline last week.', ['would have met', 'would meet', 'will meet', 'met'], 'Condicional mixto: algo general que afectó el pasado.'],
      ['When you press this button, the system ___.', ['restarts', 'will restart', 'would restart', 'restarted'], 'Zero conditional: algo que siempre pasa.'],
      ['I\'ll send it ___ I get the approval.', ['as soon as', 'if will', 'when will', 'unless'], 'as soon as + presente (no will después de as soon as).']
    ],
    pasiva: [
      ['We\'re going to ___ the office painted next week.', ['have', 'make', 'get to', 'do'], 'Causativa: have something done (alguien lo hace por nosotras).'],
      ['I was ___ a promotion last year.', ['offered', 'offer', 'offering', 'to offer'], 'Pasiva con dos objetos: I was offered a promotion.'],
      ['The CEO is said ___ resign next month.', ['to', 'that', 'for', '—'], 'Pasiva impersonal: is said to + verbo.'],
      ['Elige la frase correcta:', ['I\'ve attached the report.', 'Is attached the report.', 'Attached is the report it.', 'Is attach the report.'], '«Se adjunta el reporte» no es «Is attached…»: I\'ve attached the report o Please find the report attached.']
    ],
    reported: [
      ['She asked me where ___.', ['I lived', 'did I live', 'do I live', 'I did live'], 'Pregunta contada: sin did y con orden de afirmación.'],
      ['He told me ___ late again.', ['not to be', 'don\'t be', 'to not being', 'not be'], 'Orden negativa contada: tell someone not to + verbo.'],
      ['She ___ that she would finish it by Friday.', ['promised', 'promised me to', 'said me', 'told'], 'Reporting verbs: promise (that / to). «Said me» no existe.'],
      ['Elige la frase correcta:', ['Sara told me the meeting was cancelled.', 'Sara said me the meeting was cancelled.', 'Sara told to me the meeting was cancelled.', 'Sara said to me that the meeting is cancel.'], 'tell + persona (told me); say sin persona.']
    ]
  };
  Object.entries(SUMAR).forEach(([id, qs]) => T[id][2].push(...qs));
  T.errores = ['Errores chiquitos del español', 'Clarity Bank · Los errores chiquitos que delatan el español', [
    ['Elige la frase correcta:', ['It\'s important to finish today.', 'Is important to finish today.', 'Is important finish today.', 'It important to finish today.'], 'Toda frase necesita sujeto: «es importante» = It\'s important.'],
    ['Elige la frase correcta:', ['There are three open issues.', 'Are three open issues.', 'Have three open issues.', 'It has three open issues.'], '«Hay» = there is / there are.'],
    ['Elige la frase correcta:', ['It was a great meeting.', 'Was a great meeting.', 'Was great the meeting.', 'It a great meeting.'], 'Sujeto de relleno: It was…'],
    ['Elige la frase correcta:', ['I\'m used to working late.', 'I\'m used to work late.', 'I use to working late.', 'I used to working late now.'], 'be used to + -ing = estar acostumbrada.'],
    ['Elige la frase correcta:', ['I usually present every month.', 'I use to present every month.', 'I\'m use to present every month.', 'I used to presenting every month.'], 'used to es solo pasado; para hoy, usually.'],
    ['We ___ send reports by fax, but now we use email.', ['used to', 'use to', 'are used to', 'usually'], 'Algo que antes pasaba y ya no: used to + verbo.'],
    ['The team is getting used to ___ the new CRM.', ['using', 'use', 'used', 'uses'], 'get used to + -ing = acostumbrarse.'],
    ['Elige la frase correcta:', ['Can you tell him?', 'Can you tell to him?', 'Can you say him?', 'Can you say to him it?'], 'tell lleva a la persona directo, sin to.']
  ]];
  T.falsos = ['Falsos amigos del trabajo', 'Clarity Bank · Los errores chiquitos + AT WORK · Stop translating the pattern!', [
    ['___, I lead a team of six. (Actualmente…)', ['Currently', 'Actually', 'Eventually', 'Presently actually'], '«Actualmente» = currently. Actually es «en realidad».'],
    ['This is ___ information. Don\'t share it. (información sensible)', ['sensitive', 'sensible', 'sensibility', 'sense'], 'Sensible es «sensato». Información sensible = sensitive.'],
    ['It\'s in the shared ___. (la carpeta compartida)', ['folder', 'carpet', 'file case', 'binder carpet'], 'Carpet es alfombra; carpeta = folder.'],
    ['We ___ to launch in May. (pretendemos lanzar)', ['aim', 'pretend', 'expect us', 'try us'], 'Pretend es fingir. Pretender = aim, intend o plan.'],
    ['___, we can meet on Friday. (Eventualmente, si hace falta…)', ['If needed', 'Eventually', 'Actually', 'Eventual'], 'Eventually es «finalmente». «Eventualmente» = if needed.'],
    ['Our ___ to quality is our priority. (nuestro compromiso)', ['commitment', 'compromise', 'compromising', 'commit'], 'Compromise es ceder; compromiso con algo = commitment.'],
    ['They had an ___ about the budget. (discutieron, se pelearon)', ['argument', 'discussion', 'discuss', 'arguing'], 'Discutir (pelear) = argue / have an argument. Discuss es hablar de algo.'],
    ['Can you ___ me with this report? (ayudarme)', ['assist', 'attend', 'attend to me', 'assist to'], 'Assist = ayudar. Attend = asistir a algo.']
  ]];
  T.conectores = ['Conectores', 'Clarity Bank · Conectores', [
    ['The project was delayed. ___, we met the deadline.', ['However', 'Although', 'Despite', 'Because'], 'However conecta dos frases con contraste (va con punto o punto y coma).'],
    ['___ the delay, we met the deadline.', ['Despite', 'Although', 'However', 'Even'], 'Despite + sustantivo (sin of).'],
    ['___ we had a delay, we met the deadline.', ['Although', 'Despite', 'However', 'In spite'], 'Although + frase completa (sujeto + verbo).'],
    ['Sales increased. ___, we hired three people.', ['As a result', 'Although', 'Whereas', 'Despite'], 'Consecuencia: as a result / therefore.'],
    ['Team A works remotely, ___ Team B is in the office.', ['whereas', 'despite', 'therefore', 'in addition'], 'Contraste entre dos cosas: whereas / while.'],
    ['The tool is cheap. ___, it\'s very easy to use.', ['In addition', 'However', 'Whereas', 'Although'], 'Sumar una idea: in addition / also / moreover.'],
    ['We postponed the launch ___ the client\'s request.', ['due to', 'because', 'although', 'so'], 'due to + sustantivo; because + frase.'],
    ['We need more data ___ we can make a decision.', ['so that', 'so as', 'in order', 'for to'], 'Finalidad con una frase: so that.']
  ]];
  let IDS = Object.keys(T);
  // Práctica a medida (practica-alumnas.js): si la alumna conectada tiene su propio banco, entrena con ese (Flor, 15/12).
  const BASE = { T, IDS };
  let PROPIO = null;
  function elegir() {
    const yo = window.ATW_YO, p = yo && window.ATW_ALUMNAS && window.ATW_ALUMNAS[yo.id];
    PROPIO = p && p.entrena ? p : null;
    T = PROPIO ? PROPIO.entrena : BASE.T; IDS = PROPIO ? Object.keys(T) : BASE.IDS;
  }

  // Qué preguntas ya vio (número de ronda en que salió cada una), para no repetirlas.
  const clave = (id, i) => (PROPIO ? 'p|' : '') + id + ':' + i;
  function armarRonda() {
    const h = hist(), ult = h.ultimo, vistas = Object.assign({}, h.vistas);
    if (ult && !h.vistas) (ult.respuestas || []).forEach((x) => { vistas[clave(x.id, x.i)] = 1; });
    const r = [], porTema = {};
    // La siguiente de un tema: primero las que nunca vio; si ya vio todas, la que hace más que no ve.
    const siguiente = (id) => mezclar(T[id][2].map((q, i) => i)).filter((i) => !r.some((x) => x.id === id && x.i === i))
      .sort((p, q) => (vistas[clave(id, p)] || 0) - (vistas[clave(id, q)] || 0))[0];
    const sumar = (id) => { const i = siguiente(id); if (i === undefined) return false; r.push({ id, i }); porTema[id] = (porTema[id] || 0) + 1; return true; };
    // 1 · Hasta 5 de lo que le costó la última vez, con otras preguntas.
    mezclar(((ult && ult.reforzar) || []).filter((id) => T[id])).slice(0, 5).forEach(sumar);
    // 2 · El resto, según cómo le fue: 7 de cada 10 del nivel que le toca y las demás del otro.
    const nota = ult && ult.total ? ult.bien / ult.total : 0;
    const alto = nota >= 0.8, medio = nota >= 0.55 && !alto;
    const resto = TOTAL - r.length, nExig = Math.round(resto * (alto ? 0.7 : medio ? 0.5 : 0.3));
    const ultimaVez = (id) => Math.max(0, ...T[id][2].map((q, i) => vistas[clave(id, i)] || 0));
    const cola = (exig) => mezclar(IDS.filter((id) => EXIGENTES.includes(id) === exig)).sort((p, q) => (porTema[p] || 0) - (porTema[q] || 0) || ultimaVez(p) - ultimaVez(q));
    cola(true).slice(0, nExig).forEach(sumar);
    cola(false).slice(0, TOTAL - r.length).forEach(sumar);
    // 3 · Si faltan (bancos con pocos temas), completa con el tema que menos salió.
    while (r.length < TOTAL) { if (!mezclar(IDS).sort((p, q) => (porTema[p] || 0) - (porTema[q] || 0)).some(sumar)) break; }
    return mezclar(r);
  }

  function inicio() {
    const h = hist(), ult = h.ultimo;
    const reforzar = ult ? ult.reforzar || [] : [];
    return `<div class="head"><div><span class="eyebrow">Tu práctica</span><h1>Entrena y descubre qué reforzar</h1></div></div>
<p class="muted intro">${PROPIO ? esc(PROPIO.intro) + ' No es un examen ni una nota: es para que descubras qué te falta reforzar.' : 'Un entrenamiento con todo lo que vemos en el programa, con frases del trabajo. No es un examen ni una nota: es para que descubras qué te falta reforzar. Cada vez salen preguntas distintas: vuelve sobre lo que te costó y se ajusta a cómo te va.'}</p>
<section class="card feature"><span class="eyebrow">${TOTAL} preguntas · unos 6 minutos · cambian cada vez</span><h2>${ult ? 'Entrena otra vez' : 'Empieza tu entrenamiento'}</h2><p class="muted">Responde sin buscar nada: lo que te sale en el momento es lo que te sale en una reunión. Después de cada respuesta ves la correcta y por qué, y al final, qué temas reforzar y cómo.</p><div class="row"><a class="btn" href="#entrena/ronda">Empezar</a></div></section>
${ult ? `<section class="card"><span class="eyebrow">Tu último entrenamiento · ${esc(new Date(ult.fecha).toLocaleDateString('es'))}</span><h3>${ult.bien} de ${ult.total}</h3>
${reforzar.length ? `<p>Para reforzar:</p>${listaReforzar(reforzar)}` : '<p>¡Te fue muy bien en todos los temas!</p>'}</section>` : ''}
${(h.historial || []).length > 1 ? `<section class="card"><span class="eyebrow">Tu progreso</span><ul class="dates">${h.historial.slice(-6).reverse().map((x) => `<li><b>${esc(new Date(x.fecha).toLocaleDateString('es'))}</b><span>${x.bien} de ${x.total}</span></li>`).join('')}</ul></section>` : ''}`;
  }
  // Answer key: todas las preguntas con la respuesta correcta. En las que conviene repasar, una etiqueta amable
  // a la derecha, el porqué en una línea y la clase. No se muestra qué eligió.
  const answerKey = (items) => `<ol class="akey">${items.filter((e) => T[e.id] && T[e.id][2][e.i]).map((e) => {
    const [frase, op, porque] = T[e.id][2][e.i];
    return `<li class="${e.si ? '' : 'repasar'}"><div class="ak-row"><p>${esc(frase).replace('___', `<b class="ok-txt">${esc(op[0])}</b>`)}</p>${e.si ? '' : '<span class="pill warn">Para repasar</span>'}</div>
${e.si ? '' : `<p class="small muted">${esc(porque)} · Clase: <i>${esc(T[e.id][1])}</i></p>`}</li>`;
  }).join('')}</ol>`;
  const listaReforzar = (ids) => `<ul class="dates">${ids.map((id) => `<li><b>${esc(T[id][0])}</b><span>Mira <i>${esc(T[id][1])}</i> y practica: <a href="#entrena/refuerzo/${id}">Ejercicios de ${esc(T[id][0].toLowerCase())}</a></span></li>`).join('')}</ul>`;

  function preguntaHTML(q, n, total) {
    const [frase, op] = T[q.id][2][q.i];
    q.op = q.op || mezclar(op.map((o, k) => ({ o, ok: k === 0 })));
    return `<p class="small muted">${n} de ${total} · ${esc(T[q.id][0])}</p><p class="pz-txt">${esc(frase).replace('___', '<span class="hueco">____</span>')}</p><div class="opciones col">${q.op.map((x, k) => `<button type="button" class="btn ghost op" data-k="${k}">${esc(x.o)}</button>`).join('')}</div><p class="small" id="en-fb"></p>`;
  }

  function correr(zona, ronda, conExplicacion, alTerminar) {
    let i = 0; const res = [];
    const paso = () => {
      if (i >= ronda.length) return alTerminar(res);
      const q = ronda[i];
      zona.innerHTML = preguntaHTML(q, i + 1, ronda.length);
      $$('.op', zona).forEach((b) => (b.onclick = () => {
        const si = q.op[+b.dataset.k].ok;
        res.push({ id: q.id, i: q.i, si, elegida: q.op[+b.dataset.k].o });
        if (!conExplicacion) { i++; return paso(); }
        $$('.op', zona).forEach((x, k) => { x.disabled = true; if (q.op[k].ok) x.classList.add('si'); });
        const correcta = T[q.id][2][q.i][1][0], porque = T[q.id][2][q.i][2];
        $('#en-fb', zona).innerHTML = `${si ? '✓ ¡Bien! ' : `La respuesta es <b>${esc(correcta)}</b>. `}${esc(porque)} <button type="button" class="linkbtn small" id="en-sig">${i + 1 < ronda.length ? 'Siguiente →' : 'Ver mi resultado →'}</button>`;
        $('#en-sig', zona).onclick = () => { i++; paso(); };
      }));
    };
    paso();
  }

  function ronda() {
    return `<div class="head"><div><p><a class="linkbtn small" href="#entrena">← Entrena y descubre</a></p><span class="eyebrow">Entrenamiento</span><h1>Responde lo que te sale</h1></div></div><section class="card" id="en-z"></section>`;
  }
  function montarRonda() {
    const zona = $('#en-z'), r = armarRonda();
    correr(zona, r, true, (res) => {
      const por = {}; res.forEach((x) => { por[x.id] = por[x.id] || [0, 0]; por[x.id][1]++; if (x.si) por[x.id][0]++; });
      const reforzar = IDS.filter((id) => por[id] && por[id][0] < por[id][1]).sort((a, b) => por[a][0] - por[b][0]);
      const bien = res.filter((x) => x.si).length, h = hist();
      const respuestas = res.map((x) => ({ id: x.id, i: x.i, si: x.si }));
      const ult = { fecha: new Date().toISOString(), bien, total: res.length, reforzar, respuestas };
      const vistas = Object.assign({}, h.vistas), n = (h.rondas || 1) + 1;
      if (!h.vistas && h.ultimo) (h.ultimo.respuestas || []).forEach((x) => { vistas[clave(x.id, x.i)] = 1; });
      res.forEach((x) => { vistas[clave(x.id, x.i)] = n; });
      guardar({ vistas, rondas: n, ultimo: ult, historial: (h.historial || []).concat([{ fecha: ult.fecha, bien, total: res.length }]).slice(-20) });
      zona.innerHTML = `<h2>${bien} de ${res.length}</h2>
<div class="tbl"><table><thead><tr><th>Tema</th><th>Resultado</th></tr></thead><tbody>${IDS.filter((id) => por[id]).map((id) => `<tr><td>${esc(T[id][0])}</td><td><span class="pill ${por[id][0] === por[id][1] ? 'ok' : por[id][0] ? 'warn' : 'bad'}">${por[id][0]} de ${por[id][1]}</span></td></tr>`).join('')}</tbody></table></div>
${reforzar.length ? `<h3>Lo que te conviene reforzar</h3>${listaReforzar(reforzar.slice(0, 4))}<p class="small muted">Cuéntale a Flor en tu weekly qué temas te salieron para reforzar.</p>` : '<p>¡Excelente! Respondiste bien todo. La próxima ronda trae preguntas distintas y un poco más exigentes.</p>'}<div class="row"><a class="btn ghost" href="#entrena">Volver</a></div>`;
      window.scrollTo(0, 0);
    });
  }

  function refuerzo(id) {
    return `<div class="head"><div><p><a class="linkbtn small" href="#entrena">← Entrena y descubre</a></p><span class="eyebrow">Refuerzo · ${esc(T[id][1])}</span><h1>${esc(T[id][0])}</h1></div></div><section class="card" id="en-z"></section>`;
  }
  function montarRefuerzo(id) {
    const zona = $('#en-z');
    const r = mezclar(T[id][2].map((q, i) => ({ id, i })));
    correr(zona, r, true, (res) => {
      const bien = res.filter((x) => x.si).length;
      zona.innerHTML = `<h2>${bien} de ${res.length}</h2><p class="muted">${bien >= res.length - 1 ? '¡Muy bien! Este tema ya lo tienes. Ahora úsalo en tu próxima situación real.' : 'Mira de nuevo la clase y vuelve a hacer estos ejercicios: el orden y las opciones cambian.'}</p><p class="small">Clase: <i>${esc(T[id][1])}</i></p><div class="row"><a class="btn ghost" href="#entrena/refuerzo/${id}" onclick="setTimeout(()=>location.reload(),0)">Otra vez</a><a class="btn" href="#entrena">Volver</a></div>`;
    });
  }

  window.ATW_ENTRENA = {
    html(a, b) { elegir(); if (a === 'ronda') return ronda(); if (a === 'refuerzo' && T[b]) return refuerzo(b); return inicio(); },
    mount(a, b) { elegir(); if (a === 'ronda') return montarRonda(); if (a === 'refuerzo' && T[b]) return montarRefuerzo(b); }
  };
})();
