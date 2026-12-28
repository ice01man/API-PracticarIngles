// Oraciones para los desafíos: estructura de la oración en inglés. Contenido propio de la app.
// Mismo formato que data/lessons.js (order / choice). En "order", las palabras vienen en grupos
// para que haya un solo orden correcto; la primera empieza con mayúscula.

const order = (words, tip) => ({ type: 'order', words, answer: words.join(' '), tip });
const choice = (answer, wrong, tip) => ({ type: 'choice', q: '¿Cuál está bien escrita?', options: [answer, ...wrong], answer, tip });

export const sentenceChallenges = [
  // Afirmativas: quién + verbo + qué + dónde + cuándo
  order(['My sister', 'plays', 'the guitar', 'very well'], 'Quién + verbo + qué + cómo.'),
  order(['We', 'have', 'English', 'on Mondays'], 'El "cuándo" va al final.'),
  order(['They', 'went', 'to the beach', 'last summer'], 'Primero el lugar, después el momento.'),
  order(['The dog', 'is', 'sleeping', 'on my bed'], 'is + verbo con -ing + lugar.'),
  order(['He', 'gave', 'me', 'a present'], 'Verbo + a quién + qué.'),
  order(['We', 'are going to', 'visit', 'our cousins', 'tomorrow'], 'going to + verbo + a quién + cuándo.'),
  order(['You', 'should', 'drink', 'more water'], 'should + verbo base, sin "to".'),
  order(['I', 'want to', 'learn', 'how to swim'], 'want to + verbo base.'),
  order(['There are', 'three cats', 'in the garden'], 'There are + cantidad + lugar.'),

  // Orden de adjetivos y de always / never
  order(['She', 'has got', 'a big', 'red', 'bag'], 'Los adjetivos van antes de la cosa: primero tamaño, después color.'),
  order(['I', 'always', 'have', 'breakfast at seven'], 'always y never van antes del verbo.'),
  order(['He', 'is', 'never', 'late'], 'Con am / is / are, never va después.'),
  order(['She', 'is', 'taller', 'than', 'her brother'], 'Comparativo + than.'),
  order(['This', 'is', 'the best', 'day', 'of my life'], 'the best va antes de la cosa.'),

  // Negativas
  order(['My brother', "doesn't", 'like', 'soup'], "doesn't + verbo base (like, no likes)."),
  order(['We', "didn't", 'see', 'the monkeys'], "didn't + verbo base (see, no saw)."),
  order(['I', "can't", 'find', 'my shoes'], "can't + verbo base."),
  order(["There isn't", 'any milk', 'in the fridge'], "There isn't + any + lugar."),

  // Preguntas: (palabra para preguntar) + auxiliar + quién + verbo
  order(['Do', 'you', 'like', 'pancakes', '?'], 'Do + quién + verbo.'),
  order(['Does', 'your dad', 'work', 'in a bank', '?'], 'Does + quién + verbo base (work, no works).'),
  order(['Where', 'do', 'they', 'live', '?'], 'Where + do + quién + verbo.'),
  order(['What time', 'does', 'the film', 'start', '?'], 'What time + does + quién + verbo base.'),
  order(['Did', 'you', 'go', 'to the park', 'yesterday', '?'], 'Did + quién + verbo base (go, no went).'),
  order(['What', 'did', 'you', 'eat', 'for lunch', '?'], 'What + did + quién + verbo base.'),
  order(['Are', 'you', 'playing', 'football', 'now', '?'], 'Are + quién + verbo con -ing.'),
  order(['Is', 'there', 'a museum', 'near here', '?'], 'En la pregunta se da vuelta: Is there…?'),
  order(['Can', 'you', 'help', 'me', 'please', '?'], 'Can + quién + verbo base.'),
  order(['How many', 'apples', 'do', 'you', 'need', '?'], 'How many + cosa + do + quién + verbo.'),
  order(['Who', 'is', 'your', 'favourite', 'singer', '?'], 'favourite va antes de singer.'),

  // ¿Cuál está bien escrita?
  choice('She has got blue eyes.', ['She has got eyes blue.', 'She have got blue eyes.'], 'El adjetivo va antes: blue eyes.'),
  choice('Do you like cheese?', ['You like cheese do?', 'Does you like cheese?'], 'Do + quién + verbo.'),
  choice("He doesn't play tennis.", ["He doesn't plays tennis.", "He don't play tennis."], "He → doesn't + verbo base."),
  choice('I often watch TV.', ['I watch often TV.', 'Often I am watch TV.'], 'often va antes del verbo.'),
  choice('Where did you go?', ['Where did you went?', 'Where you did go?'], 'did + quién + verbo base.'),
  choice('It is raining today.', ['Is raining today.', 'It raining today.'], 'En inglés siempre hay que poner el sujeto: It.'),
  choice('I am nine years old.', ['I have nine years old.', 'I am nine years.'], 'La edad va con am / is / are.'),
  choice('My mum is a doctor.', ['My mum is doctor.', 'Is my mum doctor.'], 'Los trabajos llevan a / an.'),
  choice('There are two dogs in the park.', ['There is two dogs in the park.', 'Two dogs there are in the park.'], 'Más de uno → There are.'),
  choice('She can swim.', ['She can to swim.', 'She cans swim.'], 'can + verbo base, sin "to" ni "s".'),
  choice('We went to the cinema yesterday.', ['We went yesterday to cinema.', 'We goed to the cinema yesterday.'], 'go → went. El momento va al final.'),
  choice('What is your name?', ['What your name is?', 'What are your name?'], 'What + is + cosa.'),
];
