// AT WORK · Práctica a medida de cada alumna (Entrena y descubre + Pronunciación).
// Clave: el id de la alumna en la app. Acá NO van nombres, mails ni datos personales (el repo es público):
// solo su material de clase, con las frases que ella dijo y sin nombres de personas.
// entrena: mismo formato que diagnostico.js → id: [tema, clase, [[frase, opciones (la 1.ª es la correcta), por qué]]]
// pron: sonidos de sus clases (ids de pronunciacion.js), palabras para escuchar y grabarse, y frases para decir en voz alta.
(function () {
  window.ATW_ALUMNAS = {
    // 1:1 · inglés general (viajes, su trabajo de decoración). Material: clases del 03/11, 11/11 y 25/11 (Flor, 15/12)
    'd47ad12c-eb93-49ba-84c2-f36de28265d3': {
      intro: 'Tu entrenamiento con el material de tus clases con Flor: lo que haces siempre y lo que estás haciendo, like y would like, lo que estaba pasando y las frases que dijiste en clase.',
      entrena: {
        misFrases: ['Tus frases de clase', 'Tus clases con Flor · Narrative Flow', [
          ['Elige la frase correcta:', ['I don\'t like working in the office.', 'I don\'t like work in the office.', 'I don\'t like to working in the office.', 'I not like working in the office.'], 'Después de like va el verbo con -ing: I don\'t like working.'],
          ['Elige la frase correcta:', ['One day, he decided to change jobs.', 'In any moment, he decided change the job.', 'One day, he decided change jobs.', 'One day, he decided changing jobs.'], 'decide + to + verbo. «Cambiar de trabajo» es change jobs. «In any moment» es «en cualquier momento».'],
          ['Elige la frase correcta:', ['He never worked as an engineer.', 'He never worked like engineer.', 'He never worked as engineer.', 'He never worked like an engineer.'], 'Para un trabajo o un rol va as, y antes de la profesión, a / an: as an engineer.'],
          ['Elige la frase correcta:', ['She is three or four years older than me.', 'She has three, four years more than me.', 'She has three or four years older than me.', 'She is three or four years more than me.'], 'La edad va con be (I am, she is). Para comparar: older than.'],
          ['Elige la frase correcta:', ['The first bonus was a lot of money.', 'The first bonus is a lot money.', 'The first bonus was a lot money.', 'The first bonus was lot of money.'], 'a lot of + sustantivo (el of no se va) y, si pasó, was.'],
          ['Elige la frase correcta:', ['When I came back home, I was tired.', 'When I came back at home, I was tired.', 'When I came back to the home, I was tired.', 'When I come back at home, I was tired.'], 'come back home, sin at ni to.'],
          ['Elige la frase correcta:', ['I\'m a decorator.', 'I am decorator.', 'I\'m decorator.', 'I am a decorate.'], 'Antes de una profesión va a / an: I\'m a decorator.'],
          ['Elige la frase correcta:', ['On Sunday, I had lunch for my friend\'s birthday.', 'On Sunday, I have a lunch because my friend birthday.', 'On Sunday, I had a lunch because my friend birthday.', 'On Sunday, I have lunch for my friend birthday.'], 'Pasó el domingo: had lunch. «El cumpleaños de mi amiga» es my friend\'s birthday.']
        ]],
        presente: ['Lo que haces siempre y lo que estás haciendo', 'Clase del 3/11 · What You Do and What You Are Doing', [
          ['I ___ an apartment this month.', ['am decorating', 'decorate', 'decorating', 'decorates'], 'Algo de estos días (this month): am + -ing.'],
          ['I ___ as a decorator.', ['work', 'am working', 'working', 'works'], 'Tu trabajo, algo de siempre: present simple.'],
          ['I ___ to the cinema every Sunday.', ['go', 'am going', 'going', 'goes'], 'Rutina (every Sunday): present simple.'],
          ['This week I ___ my daughter in Madrid.', ['am visiting', 'visit', 'visiting', 'visits'], 'Algo de esta semana: am + -ing.'],
          ['— Hi! Are you looking for something? — No, thanks. ___', ['I\'m just looking.', 'I just looking.', 'I just look.', 'I\'m just look.'], 'Con -ing siempre va am / is / are: I\'m just looking.'],
          ['Elige la frase correcta:', ['This is my first time in Madrid because I\'m visiting my daughter.', 'This is my first time in Madrid because I visit my daughter.', 'This is my first time in Madrid because I visiting my daughter.', 'This is my first time in Madrid because I am visit my daughter.'], 'Lo que estás haciendo estos días: I\'m visiting.'],
          ['Right now we ___ the rugs for the bedroom.', ['are choosing', 'choose', 'choosing', 'are choose'], 'Ahora mismo (right now): are + -ing.'],
          ['I usually ___ lamps in small shops.', ['buy', 'am buying', 'buying', 'buys'], 'Costumbre (usually): present simple.'],
          ['My friend ___ Italian design.', ['loves', 'love', 'is loving', 'loving'], 'Con he / she, el verbo lleva -s: loves.'],
          ['— What do you do? — ___', ['I work as a decorator.', 'I am working like decorator.', 'I work like a decorator.', 'I am decorator.'], 'A qué te dedicas: I work as a decorator / I\'m a decorator.']
        ]],
        gustos: ['like, love y would like', 'Clase del 11/11 · I Would Like to Go and I Love Going', [
          ['I\'d like ___ to the old town.', ['to go', 'go', 'going', 'went'], 'would like + to + verbo: lo que quieres hacer ahora o en este viaje.'],
          ['I love ___ small villages.', ['visiting', 'visit', 'visited', 'visits'], 'Después de love va el verbo con -ing (lo que te gusta siempre).'],
          ['Would you like ___ a coffee?', ['to have', 'having', 'have', 'had'], 'Would you like + to + verbo.'],
          ['I like ___ in the morning.', ['walking', 'walk', 'walked', 'walks'], 'Después de like, el verbo nunca va solo: walking.'],
          ['My daughter likes ___ Italian food.', ['cooking', 'cook', 'cooked', 'cooks'], 'like + -ing.'],
          ['I love ___ at old furniture.', ['looking', 'look', 'looked', 'to looking'], 'love + -ing.'],
          ['Elige la frase correcta:', ['I like going to the old town.', 'I like go to the old town.', 'I like to going to the old town.', 'I\'d like going to the old town.'], 'Nunca «like go». I like going = siempre te gusta; I\'d like to go = quieres ir en este viaje.'],
          ['I want to see the rugs. → ___', ['I\'d like to see the rugs.', 'I\'d like see the rugs.', 'I\'d like seeing the rugs.', 'I like to seeing the rugs.'], 'Más amable que I want: I\'d like to + verbo.'],
          ['— Would you like to come with us? — ___', ['Yes, I\'d love to. Thank you.', 'Yes, I love.', 'Yes, I\'d love.', 'Yes, I like it to.'], 'La respuesta amable: Yes, I\'d love to.'],
          ['I would like to change the lamp ___ from the ceiling.', ['hanging', 'hang', 'hangs', 'to hanging'], 'La lámpara que cuelga del techo: the lamp hanging from the ceiling.']
        ]],
        pasadoProg: ['Lo que estaba pasando: was / were + -ing', 'Clase del 25/11 · What You Usually Do and What Is Happening Now', [
          ['When I arrived, my friend ___ for me.', ['was waiting', 'waited', 'is waiting', 'were waiting'], 'Ya estaba pasando cuando llegaste: was + -ing.'],
          ['When I arrived, everybody ___.', ['was dancing', 'danced', 'is dancing', 'were dance'], 'La escena que ya estaba en marcha: was dancing.'],
          ['People danced at the wedding. → When I arrived, people ___.', ['were dancing', 'was dancing', 'are dancing', 'dancing'], 'Con people (plural) va were + -ing.'],
          ['We ___ at dresses when the shop assistant came.', ['were looking', 'looked', 'are looking', 'was looking'], 'La acción larga en was / were + -ing; la corta (came), en pasado simple.'],
          ['I ___ to my friend when the dog came in.', ['was talking', 'talked', 'am talking', 'were talking'], 'Acción en marcha interrumpida por otra: was talking.'],
          ['Yesterday I ___ to the dress shop.', ['went', 'was going', 'go', 'goed'], 'Una acción terminada de ayer: went (pasado de go).'],
          ['My friend ___ a dress for the party right now.', ['is renting', 'rents', 'was renting', 'renting'], 'Ahora mismo (right now): is + -ing.'],
          ['Elige la frase correcta:', ['I was working when you called.', 'I working when you called.', 'I was work when you called.', 'I were working when you called.'], 'El be no se va nunca: I was working.'],
          ['These days I ___ a good book.', ['am reading', 'read', 'reading', 'was reading'], 'Algo de estos días: am + -ing.'],
          ['— How was the wedding? — ___', ['It was great! When I arrived, everybody was dancing.', 'Is great! When I arrive, everybody dancing.', 'It was great! When I arrived, everybody danced already.', 'It great! When I arrived, everybody were dancing.'], 'It was + la escena con was / were + -ing.']
        ]],
        viaje: ['Preguntas para viajar y frases completas', 'Clase del 11/11 · Plans at the hotel', [
          ['Do you know ___?', ['how far it is', 'is so far here', 'how far is it', 'how is far'], 'Para la distancia: how far. Después de Do you know…?, orden normal: it is.'],
          ['Do you know if the shops ___ open today?', ['are', 'is', '—', 'be'], 'open describe a las tiendas: the shops are open.'],
          ['Elige la frase correcta:', ['Is it far from here?', 'Is so far here?', 'It is far from here?', 'Is far from here?'], 'Pregunta corta y natural: Is it far from here?'],
          ['Elige la frase correcta:', ['It\'s good, but it\'s complicated.', 'Is good but is complicated.', 'It good, but it complicated.', 'Is good, but it\'s complicated.'], 'En inglés la frase siempre necesita sujeto: It\'s good.'],
          ['Elige la frase correcta:', ['Because the actors are good.', 'Because the good actors.', 'Because actors good.', 'Because is good the actors.'], 'Toda frase necesita sujeto y verbo: the actors are good.'],
          ['Elige la frase correcta:', ['Do you know if the shops are open today?', 'Do you know if the jobs open today?', 'Do you know if are open the shops today?', 'You know if the shops open today?'], 'shops (tiendas), no jobs (trabajos), y are open.'],
          ['— Good morning! Any plans for today? — ___', ['I\'d like to go to the old town.', 'I like go to the old town.', 'I\'d like go to the old town.', 'I going to the old town.'], 'Lo que quieres hacer hoy: I\'d like to go.'],
          ['It ___ smaller.', ['seems', 'seem', 'is seem', 'seeming'], 'Parece más chico: It seems smaller (con -s).']
        ]],
        used: ['used to y be used to', 'Tus clases con Flor · Lo que solías hacer', [
          ['I ___ live in another city, but now I live in Buenos Aires.', ['used to', 'am used to', 'use to', 'usually'], 'Algo que antes pasaba y ya no: used to + verbo.'],
          ['I\'m used to ___ with clients every day.', ['working', 'work', 'worked', 'works'], 'be used to + -ing = estar acostumbrada a.'],
          ['Elige la frase correcta:', ['I didn\'t use to travel much.', 'I didn\'t used to travel much.', 'I don\'t used to travel much.', 'I wasn\'t use to travel much.'], 'En la negativa va didn\'t use to, sin la d.'],
          ['Elige la frase correcta:', ['I usually visit two houses a day.', 'I use to visit two houses a day.', 'I\'m use to visit two houses a day.', 'I used to visiting two houses a day.'], 'used to es solo pasado. Para lo que haces hoy: usually.']
        ]],
        pasado: ['El pasado: didn\'t y la -s del presente', 'Tus clases con Flor · Errores para pulir', [
          ['I looked everywhere, but I ___ it.', ['didn\'t find', 'don\'t found', 'didn\'t found', 'not found'], 'Después de didn\'t, el verbo va en base: didn\'t find.'],
          ['Elige la frase correcta:', ['The client didn\'t like the colors.', 'The client didn\'t liked the colors.', 'The client don\'t liked the colors.', 'The client not liked the colors.'], 'didn\'t + verbo base.'],
          ['It always ___ when I\'m in a hurry.', ['happens', 'happen', 'happening', 'is happen'], 'Con it, el verbo en presente lleva -s: it happens.'],
          ['___ you buy the lamps last week?', ['Did', 'Do', 'Were', 'Have'], 'Pregunta en pasado: Did + verbo base.']
        ]]
      },
      pron: {
        sonidos: ['sh', 'j', 'v'],
        titulo: 'De tus clases con Flor',
        texto: 'Las palabras de pronunciación de tus clases. Escucha cada una, grábate y toca «Comparar».',
        palabras: ['shop', 'shoes', 'job', 'comfortable', 'engineer', 'outfit', 'collection', 'rug'],
        notas: { comfortable: 'COMF-ter-bl · tres partes, fuerte al principio', engineer: 'en-ji-NEER · fuerte al final', outfit: 'OUT-fit · fuerte en out', collection: 'co-LEC-shun', rug: 'sonido corto, boca abierta', job: 'la j como en John', shop: 'un shhh suave', shoes: 'el mismo shhh' },
        frases: ['Do you know if the shops are open today?', 'I felt comfortable in my one-piece outfit.', 'I\'m just looking at the new collection of rugs.']
      }
    }
  };
})();
