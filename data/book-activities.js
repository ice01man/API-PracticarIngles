// Actividades de "Mi libro", una entrada por unidad. Contenido propio de la app.
//
// odd:      palabra intrusa      -> [opciones, intrusa, por qué]
// mistakes: encontrá el error    -> [oración con error, palabra equivocada, oración corregida, por qué]
// sounds:   sonidos y escritura  -> tips + ejercicios (mismo formato que las lecciones)
//
// Ordenar letras, mensaje en clave y crucigrama se arman solos con las palabras de la unidad.

export const activities = {
  1: {
    odd: [
      [['breakfast', 'lunch', 'dinner', 'midnight'], 'midnight', 'Las otras son comidas.'],
      [['hop', 'skip', 'shout', 'jump'], 'shout', 'Las otras son formas de saltar.'],
      [['midday', 'snack', 'midnight', "eight o'clock"], 'snack', 'Las otras son horas del día.'],
      [['who', 'where', 'dance', 'why'], 'dance', 'Las otras son palabras para preguntar.'],
      [['Monday', 'Tuesday', 'Saturday', 'breakfast'], 'breakfast', 'Las otras son días de la semana.'],
    ],
    mistakes: [
      ['I could swim when I were five', 'were', 'I could swim when I was five', 'I → was'],
      ["She couldn't rode a bike", 'rode', "She couldn't ride a bike", "Después de couldn't va el verbo base."],
      ['Where is your birthday', 'Where', 'When is your birthday', 'Se pregunta por una fecha: when.'],
      ['He have dinner at eight', 'have', 'He has dinner at eight', 'He → has'],
      ['They could climbed trees', 'climbed', 'They could climb trees', 'Después de could va el verbo base.'],
    ],
    sounds: {
      title: 'Números que se confunden', tips: [
        '-TEEN (13 a 19) suena fuerte al final: thirTEEN.',
        '-TY (30, 40, 50…) suena fuerte al principio: THIRty.',
        'Ojo al escribir: four, fourteen, pero FORTY (sin U).',
      ],
      exercises: [
        { type: 'choice', q: '30 = ___', options: ['thirty', 'thirteen', 'three'], answer: 'thirty' },
        { type: 'choice', q: '15 = ___', options: ['fifty', 'fifteen', 'fiveteen'], answer: 'fifteen' },
        { type: 'choice', q: '40 = ___', options: ['fourty', 'forty', 'fourteen'], answer: 'forty', tip: 'forty va sin u' },
        { type: 'choice', q: '12 = ___', options: ['twelve', 'twenty', 'two'], answer: 'twelve' },
        { type: 'fill', q: '8 = ___', answer: ['eight'] },
        { type: 'fill', q: '20 = ___', answer: ['twenty'] },
      ],
    },
  },
  2: {
    odd: [
      [['tea', 'coffee', 'lemonade', 'noodles'], 'noodles', 'Las otras son bebidas.'],
      [['cup', 'glass', 'rice', 'bowl'], 'rice', 'En las otras se pone comida o bebida.'],
      [['went', 'gave', 'take', 'saw'], 'take', 'Las otras están en pasado.'],
      [['strawberries', 'apples', 'bananas', 'soup'], 'soup', 'Las otras son frutas.'],
      [['who', 'pancake', 'which', 'where'], 'pancake', 'Las otras unen oraciones.'],
    ],
    mistakes: [
      ["That's the boy which plays the drums", 'which', "That's the boy who plays the drums", 'Persona → who'],
      ['When we arrived, we eated pizza', 'eated', 'When we arrived, we ate pizza', 'eat → ate'],
      ['This is the shop who we buy milk', 'who', 'This is the shop where we buy milk', 'Lugar → where'],
      ['She gived me a bottle of water', 'gived', 'She gave me a bottle of water', 'give → gave'],
      ['Did you went to the restaurant', 'went', 'Did you go to the restaurant', 'Después de did va el verbo base.'],
    ],
    sounds: {
      title: 'Los dos sonidos de la C', tips: [
        'C + E, I, Y → suena como S: city, rice.',
        'C + A, O, U o consonante → suena como K: cat, cup.',
      ],
      exercises: [
        { type: 'choice', q: '¿En cuál la C suena como S?', options: ['cereal', 'coffee', 'cup'], answer: 'cereal' },
        { type: 'choice', q: '¿En cuál la C suena como K?', options: ['rice', 'carrot', 'city'], answer: 'carrot' },
        { type: 'choice', q: '¿En cuál la C suena como S?', options: ['juice', 'cake', 'cook'], answer: 'juice' },
        { type: 'choice', q: '¿En cuál la C suena como K?', options: ['pencil', 'face', 'picnic'], answer: 'picnic' },
        { type: 'choice', q: '¿En cuál la C suena como S?', options: ['sauce', 'corn', 'crown'], answer: 'sauce' },
      ],
    },
  },
  3: {
    odd: [
      [['shoulder', 'elbow', 'bandage', 'knee'], 'bandage', 'Las otras son partes del cuerpo.'],
      [['cough', 'cold', 'headache', 'finger'], 'finger', 'Las otras son problemas de salud.'],
      [['toe', 'neck', 'foot', 'leg'], 'neck', 'Las otras están de la cintura para abajo.'],
      [['taller', 'stronger', 'faster', 'oldest'], 'oldest', 'Las otras comparan dos cosas (-er).'],
      [['doctor', 'nurse', 'hospital', 'beach'], 'beach', 'Las otras tienen que ver con la salud.'],
    ],
    mistakes: [
      ['Ana is more taller than Leo', 'more', 'Ana is taller than Leo', 'Con -er no va more.'],
      ['He need to see a doctor', 'need', 'He needs to see a doctor', 'He → needs'],
      ["I'm not as strong than you", 'than', "I'm not as strong as you", 'as … as'],
      ['This is the bigger house in town', 'bigger', 'This is the biggest house in town', 'El más de todos → the biggest'],
      ['I want to playing football', 'playing', 'I want to play football', 'want to + verbo base'],
    ],
    sounds: {
      title: 'La K muda', tips: [
        'En KN la K no se pronuncia: knee suena "nii".',
        'KN y N suenan igual: know y no se dicen parecido.',
      ],
      exercises: [
        { type: 'choice', q: '¿Cuál empieza con el mismo sonido que "knee"?', options: ['nose', 'key', 'kite'], answer: 'nose' },
        { type: 'choice', q: '¿En cuál no se pronuncia la K?', options: ['knife', 'kitchen', 'milk'], answer: 'knife' },
        { type: 'choice', q: 'I ___ the answer.', options: ['know', 'now', 'no'], answer: 'know' },
        { type: 'choice', q: 'Listen! Somebody is ___ on the door.', options: ['knocking', 'nocking', 'kocking'], answer: 'knocking' },
        { type: 'fill', q: 'My ___ is in the middle of my leg. (k…)', answer: ['knee'] },
      ],
    },
  },
  4: {
    odd: [
      [['moon', 'star', 'island', 'sun'], 'island', 'Las otras están en el cielo.'],
      [['slowly', 'quickly', 'happy', 'carefully'], 'happy', 'Las otras son adverbios.'],
      [['wave', 'island', 'beach', 'star'], 'star', 'Las otras tienen que ver con el mar.'],
      [['threw', 'caught', 'learn', 'flew'], 'learn', 'Las otras están en pasado.'],
      [['tiger', 'waterfall', 'monkey', 'snake'], 'waterfall', 'Las otras son animales.'],
    ],
    mistakes: [
      ['She sings very good', 'good', 'She sings very well', 'Cómo canta → well'],
      ['Please walk slow in the corridor', 'slow', 'Please walk slowly in the corridor', 'Cómo caminar → slowly'],
      ['Tigers run more faster than bears', 'more', 'Tigers run faster than bears', 'Con faster no va more.'],
      ['He catched a big fish', 'catched', 'He caught a big fish', 'catch → caught'],
      ['I read more quickly that you', 'that', 'I read more quickly than you', 'Para comparar: than'],
    ],
    sounds: {
      title: 'L, LL y LE al final', tips: [
        'El mismo sonido se escribe de tres formas: school, ball, apple.',
        'LL suele ir después de una vocal corta: hill, full.',
        'LE va después de una consonante: jungle, little.',
      ],
      exercises: [
        { type: 'choice', q: '🌴 jung___', options: ['le', 'll', 'el'], answer: 'le' },
        { type: 'choice', q: '⚽ ba___', options: ['ll', 'l', 'le'], answer: 'll' },
        { type: 'choice', q: '🏫 schoo___', options: ['l', 'll', 'le'], answer: 'l' },
        { type: 'choice', q: '🍎 app___', options: ['le', 'll', 'il'], answer: 'le' },
        { type: 'choice', q: '🏞️ waterfa___', options: ['ll', 'l', 'le'], answer: 'll' },
        { type: 'choice', q: '🐢 turt___', options: ['le', 'l', 'll'], answer: 'le' },
      ],
    },
  },
  5: {
    odd: [
      [['wood', 'metal', 'wing', 'plastic'], 'wing', 'Las otras son materiales.'],
      [['striped', 'spotted', 'bright', 'scissors'], 'scissors', 'Las otras describen cómo es algo.'],
      [['costume', 'mask', 'crown', 'window'], 'window', 'Las otras se usan para disfrazarse.'],
      [['gold', 'silver', 'metal', 'wool'], 'wool', 'Las otras son metales.'],
      [['shirt', 'table', 'trousers', 'scarf'], 'table', 'Las otras son ropa.'],
    ],
    mistakes: [
      ['The scissors is made of metal', 'is', 'The scissors are made of metal', 'scissors es plural → are'],
      ["Let's to make a mask", 'to', "Let's make a mask", "Después de let's no va to."],
      ['This box is made from of card', 'from', 'This box is made of card', 'made of'],
      ['Shall we playing a game', 'playing', 'Shall we play a game', 'Shall we + verbo base'],
      ['We could used blue paper', 'used', 'We could use blue paper', 'could + verbo base'],
    ],
    sounds: {
      title: 'IGH y I-E suenan igual', tips: [
        'IGH suena "ai": light, night. La GH es muda.',
        'I + consonante + E también suena "ai": kite, white.',
      ],
      exercises: [
        { type: 'choice', q: '¿Cuál rima con "night"?', options: ['white', 'eight', 'sit'], answer: 'white' },
        { type: 'choice', q: '¿Cuál tiene el sonido de "light"?', options: ['five', 'big', 'fish'], answer: 'five' },
        { type: 'choice', q: 'The sun is very br___t.', options: ['igh', 'i', 'ai'], answer: 'igh' },
        { type: 'choice', q: 'I can fly my ___ in the park.', options: ['kite', 'kight', 'kit'], answer: 'kite' },
        { type: 'choice', q: '¿Cuál NO tiene el sonido "ai"?', options: ['ring', 'right', 'time'], answer: 'ring' },
      ],
    },
  },
  6: {
    odd: [
      [['maths', 'history', 'rucksack', 'science'], 'rucksack', 'Las otras son materias.'],
      [['laptop', 'app', 'website', 'glue'], 'glue', 'Las otras son de tecnología.'],
      [['drawing', 'singing', 'swim', 'running'], 'swim', 'Las otras terminan en -ing.'],
      [['dictionary', 'e-book', 'bin', 'comic'], 'bin', 'Las otras se leen.'],
      [['teacher', 'pupil', 'classmate', 'timetable'], 'timetable', 'Las otras son personas.'],
    ],
    mistakes: [
      ['You should to study more', 'to', 'You should study more', 'Después de should no va to.'],
      ["She's good in maths", 'in', "She's good at maths", 'good at'],
      ["I'm good at swim", 'swim', "I'm good at swimming", 'good at + verbo con -ing'],
      ['He shoulds wear a coat', 'shoulds', 'He should wear a coat', 'should no lleva s'],
      ['They is good at sports', 'is', 'They are good at sports', 'They → are'],
    ],
    sounds: {
      title: 'F y PH', tips: [
        'PH suena igual que F: photo, phone.',
        'Hay que acordarse de cuál lleva PH, porque de oído no se nota.',
      ],
      exercises: [
        { type: 'choice', q: '📸', options: ['photo', 'foto', 'fhoto'], answer: 'photo' },
        { type: 'choice', q: '🐘', options: ['elephant', 'elefant', 'elepant'], answer: 'elephant' },
        { type: 'choice', q: '🐬', options: ['dolphin', 'dolfin', 'dolpin'], answer: 'dolphin' },
        { type: 'choice', q: '🐟', options: ['fish', 'phish', 'fich'], answer: 'fish' },
        { type: 'choice', q: '¿Qué materia tiene el sonido F?', options: ['geography', 'history', 'maths'], answer: 'geography' },
        { type: 'fill', q: '📱 I call my friends on my ___. (5 letras)', answer: ['phone'] },
      ],
    },
  },
  7: {
    odd: [
      [['waiter', 'singer', 'driver', 'clever'], 'clever', 'Las otras son trabajos.'],
      [['kind', 'friendly', 'brave', 'unkind'], 'unkind', 'Las otras son cualidades buenas.'],
      [['tall', 'thin', 'lazy', 'blond'], 'lazy', 'Las otras dicen cómo se ve alguien.'],
      [['photographer', 'camera', 'journalist', 'designer'], 'camera', 'Las otras son personas.'],
      [['uncle', 'aunt', 'actor', 'cousin'], 'actor', 'Las otras son de la familia.'],
    ],
    mistakes: [
      ['What do your sister look like', 'do', 'What does your sister look like', 'your sister = she → does'],
      ["If it rains, we stays at home", 'stays', 'If it rains, we stay at home', 'we → stay'],
      ['When she get home, she has a snack', 'get', 'When she gets home, she has a snack', 'she → gets'],
      ['My uncle is a cooker', 'cooker', 'My uncle is a cook', 'La persona es cook. Cooker es la cocina (el aparato).'],
      ["What are your brother like", 'are', "What is your brother like", 'your brother = he → is'],
    ],
    sounds: {
      title: '-ER, -AR y -OR', tips: [
        'Al final de la palabra las tres suenan casi igual, suavecito.',
        'Muchos trabajos terminan en -ER: teacher, waiter. Algunos en -OR: actor, doctor.',
        '-AR es menos común: popular, sugar.',
      ],
      exercises: [
        { type: 'choice', q: '🎬 act___', options: ['or', 'er', 'ar'], answer: 'or' },
        { type: 'choice', q: '🎤 sing___', options: ['er', 'or', 'ar'], answer: 'er' },
        { type: 'choice', q: '😎 popul___', options: ['ar', 'er', 'or'], answer: 'ar' },
        { type: 'choice', q: '👩‍⚕️ doct___', options: ['or', 'er', 'ar'], answer: 'or' },
        { type: 'choice', q: '📸 photograph___', options: ['er', 'ar', 'or'], answer: 'er' },
        { type: 'choice', q: '🗓️ calend___', options: ['ar', 'or', 'er'], answer: 'ar' },
      ],
    },
  },
  8: {
    odd: [
      [['north', 'south', 'east', 'left'], 'left', 'Las otras son puntos cardinales.'],
      [['museum', 'theatre', 'stamp', 'bank'], 'stamp', 'Las otras son lugares.'],
      [['across', 'through', 'over', 'hotel'], 'hotel', 'Las otras dicen por dónde se mueve algo.'],
      [['plane', 'bus', 'airport', 'train'], 'airport', 'Las otras son medios de transporte.'],
      [['tomorrow', 'next week', 'yesterday', 'next year'], 'yesterday', 'Las otras son del futuro.'],
    ],
    mistakes: [
      ["She is going to visits a museum", 'visits', 'She is going to visit a museum', 'going to + verbo base'],
      ['They is going to travel', 'is', 'They are going to travel', 'They → are'],
      ["I'm go to buy a stamp", 'go', "I'm going to buy a stamp", "I'm going to"],
      ['We drove into the tunnel and out from it', 'from', 'We drove into the tunnel and out of it', 'out of'],
      ['Turn to left at the bank', 'to', 'Turn left at the bank', 'Turn left, sin to'],
    ],
    sounds: {
      title: 'Los dos sonidos de TH', tips: [
        'Suave, con aire, la lengua entre los dientes: think, three, north.',
        'Con voz, vibrando: this, that, mother.',
        'Truco: poné la mano en la garganta. Si vibra, es como this.',
      ],
      exercises: [
        { type: 'choice', q: '¿Cuál suena como "think"?', options: ['three', 'this', 'mother'], answer: 'three' },
        { type: 'choice', q: '¿Cuál suena como "this"?', options: ['that', 'theatre', 'bath'], answer: 'that' },
        { type: 'choice', q: '¿Cuál suena como "north"?', options: ['south', 'brother', 'they'], answer: 'south' },
        { type: 'choice', q: '¿Cuál suena como "mother"?', options: ['father', 'mouth', 'thirty'], answer: 'father' },
        { type: 'choice', q: 'My birthday is on ___.', options: ['Thursday', 'Tursday', 'Fursday'], answer: 'Thursday' },
      ],
    },
  },
  9: {
    odd: [
      [['tent', 'suitcase', 'rucksack', 'noisy'], 'noisy', 'Las otras son cosas para viajar.'],
      [['pyjamas', 'trainers', 'postcard', 'T-shirt'], 'postcard', 'Las otras son ropa o calzado.'],
      [['bored', 'tired', 'excited', 'surprising'], 'surprising', 'Las otras dicen cómo se siente alguien (-ed).'],
      [['excellent', 'special', 'horrible', 'lucky'], 'horrible', 'Las otras son cosas buenas.'],
      [['before', 'after', 'when', 'huge'], 'huge', 'Las otras ordenan en el tiempo.'],
    ],
    mistakes: [
      ["I'm very boring. I've got nothing to do", 'boring.', "I'm very bored. I've got nothing to do", 'Cómo te sentís → bored'],
      ['The trip was very excited', 'excited', 'The trip was very exciting', 'Cómo fue el viaje → exciting'],
      ['After we eat, we went to the beach', 'eat,', 'After we ate, we went to the beach', 'Las dos partes en pasado: ate'],
      ['I clean my teeth before I going to bed', 'going', 'I clean my teeth before I go to bed', 'before I go'],
      ['She was frightening of the dark', 'frightening', 'She was frightened of the dark', 'Cómo se sentía → frightened'],
    ],
    sounds: {
      title: 'GE suena como J', tips: [
        'Al final de la palabra, GE suena como la J de jam: orange, huge.',
        'La G sola al final suena dura: dog, bag.',
      ],
      exercises: [
        { type: 'choice', q: '¿Cuál termina con el sonido de "huge"?', options: ['orange', 'dog', 'big'], answer: 'orange' },
        { type: 'choice', q: '¿Cuál tiene el sonido de "jam"?', options: ['giraffe', 'goat', 'girl'], answer: 'giraffe' },
        { type: 'choice', q: 'I heard a ___ noise.', options: ['strange', 'stranje', 'strang'], answer: 'strange' },
        { type: 'choice', q: '¿Cuál NO tiene el sonido de "jam"?', options: ['garden', 'village', 'jungle'], answer: 'garden' },
        { type: 'choice', q: 'My grandparents live in a small ___.', options: ['village', 'villaje', 'villag'], answer: 'village' },
      ],
    },
  },
};
