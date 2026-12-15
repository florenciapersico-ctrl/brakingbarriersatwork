// AT WORK · Práctica a medida de cada alumna (Entrena y descubre + Pronunciación).
// Clave: el id de la alumna en la app. Acá NO van nombres, mails ni nada personal (el repo es público):
// solo los temas que viene trabajando con Flor, con frases de su mundo.
// entrena: mismo formato que diagnostico.js → id: [tema, clase, [[frase, opciones (la 1.ª es la correcta), por qué]]]
// pron: sonidos que vieron en clase (ids de pronunciacion.js) y las palabras de clase para escuchar y grabarse.
(function () {
  window.ATW_ALUMNAS = {
    // 1:1 · inglés general: viajes, small talk y contar su trabajo de decoración (Flor, 15/12)
    '2373b21a-707c-4eb4-9486-9ba797fcac94': {
      intro: 'Tu entrenamiento con lo que vienes viendo con Flor en tus clases: lo que estaba pasando, used to, el pasado, los gustos, el small talk y las preguntas para viajar. Cada vez salen preguntas distintas.',
      entrena: {
        pasadoProg: ['Lo que estaba pasando: was / were + -ing', 'Tu clase con Flor · Lo que estaba pasando', [
          ['When you called me, I ___ a living room in Palermo.', ['was decorating', 'decorated', 'am decorating', 'were decorating'], 'Algo en progreso cuando pasó otra cosa: I was + -ing.'],
          ['At eight o\'clock last night, we ___ dinner.', ['were having', 'was having', 'are having', 'had having'], 'Con we, you y they va were + -ing.'],
          ['My friend ___ for me at the airport when my flight landed.', ['was waiting', 'waited', 'is waiting', 'were waiting'], 'Lo que estaba pasando en ese momento: she was waiting (no «she wait»).'],
          ['Elige la frase correcta:', ['While I was painting the wall, my phone rang.', 'While I painted the wall, my phone was ringing.', 'While I was paint the wall, my phone rang.', 'While I painting the wall, my phone rang.'], 'La acción larga va con was + -ing; la corta que la interrumpe, en pasado simple.'],
          ['What ___ you doing when the client arrived?', ['were', 'did', 'was', 'are'], 'Pregunta sobre algo en progreso: What were you doing…?'],
          ['It ___ when we left the hotel, so we took a taxi.', ['was raining', 'rained', 'is raining', 'were raining'], 'Algo que estaba pasando en ese momento: it was raining.']
        ]],
        used: ['used to y be used to', 'Tu clase con Flor · Lo que solías hacer', [
          ['I ___ live in Córdoba, but now I live in Buenos Aires.', ['used to', 'am used to', 'use to', 'usually'], 'Algo que antes pasaba y ya no: used to + verbo.'],
          ['I\'m used to ___ with clients every day.', ['working', 'work', 'worked', 'works'], 'be used to + -ing = estar acostumbrada a.'],
          ['Elige la frase correcta:', ['I didn\'t use to travel much.', 'I didn\'t used to travel much.', 'I don\'t used to travel much.', 'I wasn\'t use to travel much.'], 'En la negativa va didn\'t use to, sin la d.'],
          ['She ___ getting up early. She does it every day.', ['is used to', 'used to', 'use to', 'uses to'], 'Una costumbre de hoy: is used to + -ing.'],
          ['Elige la frase correcta:', ['I usually visit two houses a day.', 'I use to visit two houses a day.', 'I\'m use to visit two houses a day.', 'I used to visiting two houses a day.'], 'used to es solo pasado. Para lo que haces hoy: usually.'],
          ['When I was a child, we ___ spend the summer by the sea.', ['used to', 'were used to', 'use to', 'are used to'], 'Una costumbre del pasado: used to + verbo.']
        ]],
        didnt: ['El pasado en negativa y pregunta', 'Tu clase con Flor · El pasado', [
          ['I looked everywhere, but I ___ the fabric I wanted.', ['didn\'t find', 'don\'t found', 'didn\'t found', 'not found'], 'Después de didn\'t, el verbo va en su forma base: didn\'t find.'],
          ['She ___ the email yesterday.', ['didn\'t send', 'didn\'t sent', 'don\'t sent', 'not sent'], 'didn\'t ya marca el pasado: el verbo queda en base (send).'],
          ['___ you buy the lamps last week?', ['Did', 'Do', 'Were', 'Have'], 'Pregunta en pasado: Did + verbo base.'],
          ['We ___ to the beach because it was cold.', ['didn\'t go', 'didn\'t went', 'don\'t went', 'not went'], 'didn\'t + go (nunca didn\'t went).'],
          ['Elige la frase correcta:', ['The client didn\'t like the colors.', 'The client didn\'t liked the colors.', 'The client don\'t liked the colors.', 'The client not liked the colors.'], 'didn\'t + verbo base: didn\'t like.'],
          ['Elige la frase correcta:', ['Did you see the design?', 'Did you saw the design?', 'Do you saw the design?', 'Saw you the design?'], 'Did + verbo base: Did you see…?']
        ]],
        tercera: ['La -s con he, she e it', 'Tu clase con Flor · El presente', [
          ['It always ___ when I\'m in a hurry.', ['happens', 'happen', 'happening', 'is happen'], 'Con it, el verbo en presente lleva -s: it happens.'],
          ['My brother ___ in a bank.', ['works', 'work', 'working', 'is work'], 'Con he / she, el verbo lleva -s: he works.'],
          ['She ___ like modern furniture.', ['doesn\'t', 'don\'t', 'isn\'t', 'not'], 'Con he / she / it, la negativa es doesn\'t.'],
          ['___ your client live near here?', ['Does', 'Do', 'Is', 'Are'], 'Pregunta con he / she / it: Does…?'],
          ['Elige la frase correcta:', ['My sister has a beautiful apartment.', 'My sister have a beautiful apartment.', 'My sister haves a beautiful apartment.', 'My sister is have a beautiful apartment.'], 'have con he / she / it es has.'],
          ['The store ___ at ten every day.', ['opens', 'open', 'is opening', 'opening'], 'Rutina con it: opens.']
        ]],
        gustos: ['like, love y would like', 'Tu clase con Flor · like, love y would like', [
          ['I don\'t like ___ in an office.', ['working', 'work', 'worked', 'works'], 'Después de like va el verbo con -ing (o to + verbo), nunca solo.'],
          ['I would like ___ the kitchen.', ['to change', 'changing', 'change', 'changed'], 'would like + to + verbo: lo que te gustaría.'],
          ['She loves ___ old furniture.', ['restoring', 'restore', 'restored', 'restores'], 'Después de love va el verbo con -ing (o to + verbo).'],
          ['Would you like ___ a tour of the house?', ['to take', 'taking', 'take', 'took'], 'Would you like + to + verbo.'],
          ['Elige la frase correcta:', ['I enjoy decorating small spaces.', 'I enjoy to decorate small spaces.', 'I enjoy decorate small spaces.', 'I enjoy decorated small spaces.'], 'enjoy va siempre con -ing.'],
          ['I\'d love ___ Italy next year.', ['to visit', 'visiting', 'visit', 'visited'], 'would love + to + verbo.']
        ]],
        decide: ['decide, want y need + to', 'Tu clase con Flor · Verbos que piden to', [
          ['He decided ___ his job.', ['to change', 'change', 'changing', 'changed'], 'decide + to + verbo.'],
          ['I want ___ a new rug for the living room.', ['to buy', 'buy', 'buying', 'bought'], 'want + to + verbo.'],
          ['We need ___ the measurements first.', ['to check', 'check', 'checking', 'checked'], 'need + to + verbo.'],
          ['She hopes ___ her own studio one day.', ['to open', 'open', 'opening', 'opened'], 'hope + to + verbo.'],
          ['I\'m planning ___ my mom\'s house.', ['to redecorate', 'redecorate', 'redecorated', 'redecorates'], 'plan + to + verbo.'],
          ['They forgot ___ the paint.', ['to order', 'order', 'ordered', 'orders'], 'forget + to + verbo: se olvidaron de hacerlo.']
        ]],
        presente: ['Presente simple o continuo', 'Tu clase con Flor · Lo que haces y lo que estás haciendo', [
          ['Right now I ___ on a project for a restaurant.', ['am working', 'work', 'works', 'worked'], 'Algo que está pasando ahora: am + -ing.'],
          ['I usually ___ my clients on Mondays.', ['visit', 'am visiting', 'visiting', 'visits'], 'Rutina: presente simple.'],
          ['Look! The painters ___ the ceiling.', ['are painting', 'paint', 'painted', 'is painting'], 'Algo que pasa justo ahora: are + -ing.'],
          ['— What ___ you do? — I\'m an interior designer.', ['do', 'are', 'does', 'is'], 'Para preguntar a qué se dedica alguien: What do you do?'],
          ['This week I ___ from home.', ['am working', 'work', 'works', 'worked'], 'Algo temporal, de estos días: am + -ing.'],
          ['She ___ coffee every morning.', ['drinks', 'is drinking', 'drink', 'drinking'], 'Rutina con she: drinks.']
        ]],
        preguntas: ['Preguntas indirectas para viajar', 'Tu clase con Flor · Preguntas indirectas', [
          ['Can you tell me where ___?', ['the bathroom is', 'is the bathroom', 'the bathroom it is', 'is it the bathroom'], 'En la pregunta indirecta, el orden es de afirmación: where the bathroom is.'],
          ['Do you know what time ___?', ['the store opens', 'does the store open', 'opens the store', 'the store does open'], 'Pregunta indirecta: sin does y en orden de afirmación.'],
          ['I\'d like to know how much ___.', ['this lamp costs', 'does this lamp cost', 'costs this lamp', 'is cost this lamp'], 'how much + sujeto + verbo: this lamp costs.'],
          ['Could you tell me when ___?', ['the train leaves', 'does the train leave', 'leaves the train', 'the train does leave'], 'Pregunta indirecta: the train leaves.'],
          ['Do you know if ___ a pharmacy near here?', ['there is', 'is there', 'there it is', 'it is there'], 'Después de if, orden de afirmación: there is.'],
          ['Elige la frase correcta:', ['Can you tell me what you mean?', 'Can you tell me what do you mean?', 'Can you tell me what mean you?', 'Can you tell me what means you?'], 'Pregunta indirecta: what you mean, sin do.']
        ]],
        smalltalk: ['Small talk: reacciona, suma y pregunta', 'Tu clase con Flor · Small talk (React · Add · Ask back)', [
          ['— How was your weekend? — ___', ['Great, thanks! I went to a design fair. How about you?', 'Good.', 'Yes.', 'I go to a design fair.'], 'Reacciona, suma un dato y devuelve la pregunta.'],
          ['— I just got back from Brazil. — ___', ['Oh, nice! How was it?', 'Ok.', 'Brazil.', 'Why?'], 'Reacciona con interés y haz una pregunta para seguir la charla.'],
          ['Para devolver la pregunta, dices:', ['How about you?', 'And you how?', 'What about of you?', 'How you?'], 'How about you? / What about you?'],
          ['— What do you do? — ___', ['I\'m an interior designer. I love working with small spaces. What about you?', 'Interior designer.', 'I do interior designer.', 'I work like interior designer.'], 'Responde, suma algo tuyo y devuelve la pregunta.'],
          ['Para reaccionar con interés, dices:', ['That sounds amazing!', 'It sounds amazed!', 'That sound amazing!', 'Sounds amazingly!'], 'That sounds + adjetivo (con -s en sounds).'],
          ['— It\'s so hot today! — ___', ['I know! Is it always like this here?', 'Yes.', 'Hot.', 'I know it.'], 'Reacciona y suma una pregunta para seguir.']
        ]],
        articulos: ['as a, a / an y the', 'Tu clase con Flor · Artículos', [
          ['He worked ___ engineer for ten years.', ['as an', 'like', 'like an', 'as'], 'Profesión o rol: as + a / an (no like).'],
          ['I\'m ___ interior designer.', ['an', 'a', '—', 'the'], 'Con profesiones va a / an; an antes de sonido de vocal.'],
          ['Elige la frase correcta:', ['She works as a decorator.', 'She works like decorator.', 'She works as decorator.', 'She works of decorator.'], 'works as a + profesión.'],
          ['I love ___ plants. They make any room look better.', ['—', 'the', 'a', 'an'], 'Hablando de algo en general, sin artículo.'],
          ['Can you close ___ window, please?', ['the', 'a', '—', 'an'], 'Una ventana específica, la que los dos ven: the.'],
          ['Elige la frase correcta:', ['Life is beautiful.', 'The life is beautiful.', 'A life is beautiful.', 'Life are beautiful.'], 'En general, sin artículo: Life is…']
        ]]
      },
      pron: {
        sonidos: ['sh', 'j', 'o'],
        titulo: 'Lo que vimos con Flor',
        texto: 'Los sonidos de shop, shoes y job. Escucha cada palabra, grábate y compárate.',
        palabras: ['shop', 'shoes', 'job', 'chair', 'share', 'design', 'kitchen', 'furniture']
      }
    }
  };
})();
