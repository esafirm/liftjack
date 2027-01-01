import { withEquipment, type Entry } from './entry.ts'

const cardio = (e: Omit<Entry, 'category'>): Entry => ({ tracking: 'distance_time', ...e, category: 'cardio' })
const stretch = (e: Omit<Entry, 'category' | 'tracking'>): Entry => ({ ...e, category: 'stretching', tracking: 'time' })

export const cardioFree = withEquipment('body-only', [
  cardio({
    slug: 'running', name: 'Running', muscle: 'quadriceps', also: ['calves', 'hamstrings', 'glutes'],
    steps: [
      'Start with five easy minutes before you pick up the pace.',
      'Take short, quick steps and land with your foot under your hips.',
      'Run easy enough to talk on most days, and add distance little by little.',
    ],
    es: {
      name: 'Correr',
      steps: [
        'Empieza con cinco minutos suaves antes de subir el ritmo.',
        'Da pasos cortos y rápidos, apoyando el pie debajo de la cadera.',
        'Corre la mayoría de los días a un ritmo que te deje hablar y aumenta la distancia poco a poco.',
      ],
    },
  }),
  cardio({
    slug: 'walking', name: 'Walking', muscle: 'quadriceps', also: ['calves', 'glutes'],
    steps: [
      'Walk tall with relaxed shoulders and let your arms swing.',
      'Keep a pace that makes you breathe a little faster.',
      'Add hills or time when it gets easy.',
    ],
    es: {
      name: 'Caminar',
      steps: [
        'Camina erguido, con los hombros relajados y los brazos sueltos.',
        'Mantén un paso que te haga respirar un poco más rápido.',
        'Añade cuestas o tiempo cuando te resulte fácil.',
      ],
    },
  }),
  cardio({
    slug: 'hiking', name: 'Hiking', muscle: 'quadriceps', also: ['glutes', 'calves', 'hamstrings'],
    steps: [
      'Choose a route that fits your fitness and the weather, and carry water.',
      'Take short steps uphill and keep a pace you can hold.',
      'Bend your knees on the way down to soften each step.',
    ],
    es: {
      name: 'Senderismo',
      steps: [
        'Elige una ruta adecuada a tu forma y al tiempo, y lleva agua.',
        'Da pasos cortos en las subidas y mantén un ritmo sostenible.',
        'Flexiona las rodillas en las bajadas para suavizar cada paso.',
      ],
    },
  }),
  cardio({
    slug: 'swimming', name: 'Swimming', muscle: 'lats', also: ['shoulders', 'triceps', 'quadriceps'],
    steps: [
      'Swim a few easy lengths to warm up.',
      'Stay long in the water and breathe out while your face is under.',
      'Rest at the wall when your technique falls apart.',
    ],
    es: {
      name: 'Natación',
      steps: [
        'Nada unos largos suaves para calentar.',
        'Mantente estirado en el agua y suelta el aire con la cara sumergida.',
        'Descansa en la pared cuando pierdas la técnica.',
      ],
    },
  }),
])

export const cardioMachine = withEquipment('machine', [
  cardio({
    slug: 'treadmill', name: 'Treadmill Running', muscle: 'quadriceps', also: ['calves', 'hamstrings', 'glutes'],
    steps: [
      'Clip on the safety key and start the belt at walking speed.',
      'Raise the speed step by step and run in the middle of the belt without holding the rails.',
      'Slow down to a walk for a few minutes before you stop.',
    ],
    es: {
      name: 'Correr en cinta',
      steps: [
        'Ponte la llave de seguridad y empieza con la cinta a paso de caminar.',
        'Sube la velocidad poco a poco y corre en el centro sin agarrarte a las barras.',
        'Camina unos minutos antes de parar.',
      ],
    },
  }),
  cardio({
    slug: 'incline-treadmill-walk', name: 'Incline Treadmill Walk', muscle: 'glutes', also: ['calves', 'hamstrings', 'quadriceps'],
    steps: [
      'Start flat, then raise the incline to between 5 and 12 percent.',
      'Walk with your whole foot on the belt and don’t hang on the rails.',
      'Lower the incline if you have to lean forward to keep up.',
    ],
    es: {
      name: 'Caminar en cinta con inclinación',
      steps: [
        'Empieza en llano y sube la inclinación entre el 5 y el 12 por ciento.',
        'Camina apoyando todo el pie y sin colgarte de las barras.',
        'Baja la inclinación si tienes que echarte hacia delante para seguir el ritmo.',
      ],
    },
  }),
  cardio({
    slug: 'stationary-bike', name: 'Stationary Bike', muscle: 'quadriceps', also: ['hamstrings', 'calves', 'glutes'],
    steps: [
      'Set the saddle so your knee is slightly bent at the bottom of the pedal stroke.',
      'Warm up with light resistance for five minutes.',
      'Keep an even pace of 70 to 90 turns a minute and add resistance as you need it.',
    ],
    es: {
      name: 'Bicicleta estática',
      steps: [
        'Ajusta el sillín para que la rodilla quede algo flexionada con el pedal abajo.',
        'Calienta cinco minutos con poca resistencia.',
        'Mantén un ritmo constante de 70 a 90 pedaladas por minuto y sube la resistencia según necesites.',
      ],
    },
  }),
  cardio({
    slug: 'air-bike', name: 'Air Bike', muscle: 'quadriceps', also: ['shoulders', 'hamstrings', 'triceps'],
    steps: [
      'Set the saddle at hip height and hold the handles loosely.',
      'Push and pull with your arms while you pedal.',
      'The harder you go, the more it resists, so start sprints with care.',
    ],
    es: {
      name: 'Bicicleta de aire',
      steps: [
        'Pon el sillín a la altura de la cadera y sujeta los manillares sin apretar.',
        'Empuja y tira con los brazos mientras pedaleas.',
        'Cuanto más fuerte vas, más resiste, así que empieza los sprints con cabeza.',
      ],
    },
  }),
  cardio({
    slug: 'rowing-machine', name: 'Rowing Machine', muscle: 'middle-back', also: ['quadriceps', 'hamstrings', 'lats', 'biceps'],
    steps: [
      'Strap your feet in and sit tall with your arms straight and your knees bent.',
      'Push with your legs first, then lean back a little and pull the handle to your ribs.',
      'Return in the opposite order: arms, torso, then knees.',
    ],
    es: {
      name: 'Máquina de remo',
      steps: [
        'Sujeta los pies y siéntate erguido con los brazos estirados y las rodillas flexionadas.',
        'Empuja primero con las piernas, inclínate un poco atrás y lleva el agarre a las costillas.',
        'Vuelve en orden inverso: brazos, torso y rodillas.',
      ],
    },
  }),
  cardio({
    slug: 'elliptical', name: 'Elliptical Machine', muscle: 'quadriceps', also: ['glutes', 'hamstrings', 'calves'],
    steps: [
      'Step on and start with easy resistance.',
      'Stand tall, keep your heels down and push the handles as well as the pedals.',
      'Raise the resistance rather than letting the pedals run away with you.',
    ],
    es: {
      name: 'Elíptica',
      steps: [
        'Súbete y empieza con poca resistencia.',
        'Mantente erguido, con los talones apoyados, y empuja tanto los brazos como los pedales.',
        'Sube la resistencia en vez de dejar que los pedales te lleven.',
      ],
    },
  }),
  cardio({
    slug: 'stair-climber', name: 'Stair Climber', muscle: 'glutes', also: ['quadriceps', 'calves', 'hamstrings'], tracking: 'time',
    steps: [
      'Start at a slow speed and hold the rails only for balance.',
      'Put your whole foot on each step and stand tall.',
      'Slow the machine down before you step off.',
    ],
    es: {
      name: 'Escaladora',
      steps: [
        'Empieza a poca velocidad y usa las barras solo para el equilibrio.',
        'Apoya todo el pie en cada escalón y mantente erguido.',
        'Reduce la velocidad antes de bajarte.',
      ],
    },
  }),
  cardio({
    slug: 'ski-erg', name: 'Ski Erg', muscle: 'lats', also: ['triceps', 'abdominals', 'shoulders'],
    steps: [
      'Stand with your feet hip width apart and hold the handles above your head.',
      'Pull down by bending your hips and knees, then finish past your thighs with straight arms.',
      'Stand tall again as your arms come back up.',
    ],
    es: {
      name: 'Máquina de esquí',
      steps: [
        'Ponte con los pies a la anchura de la cadera y sujeta los agarres por encima de la cabeza.',
        'Tira hacia abajo flexionando cadera y rodillas y termina más allá de los muslos con los brazos rectos.',
        'Vuelve a estirarte mientras suben los brazos.',
      ],
    },
  }),
])

export const cardioOther = withEquipment('other', [
  cardio({
    slug: 'cycling', name: 'Cycling', muscle: 'quadriceps', also: ['glutes', 'hamstrings', 'calves'],
    steps: [
      'Check your tyres, brakes and helmet before you set off.',
      'Use a light gear and turn the pedals quickly instead of pushing a heavy one.',
      'Eat and drink on rides longer than an hour.',
    ],
    es: {
      name: 'Ciclismo',
      steps: [
        'Revisa ruedas, frenos y casco antes de salir.',
        'Usa un desarrollo ligero y pedalea rápido en lugar de mover uno pesado.',
        'Come y bebe en salidas de más de una hora.',
      ],
    },
  }),
  cardio({
    slug: 'jump-rope', name: 'Jump Rope', muscle: 'calves', also: ['quadriceps', 'shoulders', 'forearms'], tracking: 'time',
    steps: [
      'Choose a rope whose handles reach your armpits when you stand on the middle.',
      'Turn it with your wrists and keep your elbows close.',
      'Jump only a few centimetres and land on the balls of your feet.',
    ],
    es: {
      name: 'Saltar la comba',
      steps: [
        'Elige una cuerda cuyos mangos lleguen a las axilas al pisarla por el centro.',
        'Gírala con las muñecas y mantén los codos cerca.',
        'Salta solo unos centímetros y cae con la parte delantera del pie.',
      ],
    },
  }),
  cardio({
    slug: 'battle-ropes', name: 'Battle Ropes', muscle: 'shoulders', also: ['forearms', 'abdominals', 'lats'], tracking: 'time',
    steps: [
      'Hold one end of the rope in each hand and bend your knees a little.',
      'Move your arms up and down fast, one after the other, to send waves to the anchor.',
      'Keep your stomach tight and breathe.',
    ],
    es: {
      name: 'Cuerdas de batida',
      steps: [
        'Sujeta un extremo de la cuerda con cada mano y flexiona un poco las rodillas.',
        'Mueve los brazos arriba y abajo rápido y alternando para enviar ondas hasta el anclaje.',
        'Mantén el abdomen apretado y respira.',
      ],
    },
  }),
])

export const stretches = withEquipment('body-only', [
  stretch({
    slug: 'hamstring-stretch', name: 'Standing Hamstring Stretch', muscle: 'hamstrings', also: ['calves'],
    steps: [
      'Put one heel on a low step with that leg straight and your toes up.',
      'Lean forward from the hips with a flat back until you feel a mild pull.',
      'Hold for 20 to 30 seconds without bouncing, then change legs.',
    ],
    es: {
      name: 'Estiramiento de isquios de pie',
      steps: [
        'Apoya un talón en un escalón bajo con esa pierna recta y la punta hacia arriba.',
        'Inclínate desde la cadera con la espalda recta hasta notar un tirón suave.',
        'Aguanta de 20 a 30 segundos sin rebotes y cambia de pierna.',
      ],
    },
  }),
  stretch({
    slug: 'quad-stretch', name: 'Standing Quad Stretch', muscle: 'quadriceps',
    steps: [
      'Stand on one leg, holding a wall if you need it.',
      'Take your other ankle and bring the heel towards your glutes with your knees together.',
      'Tuck your hips under a little and hold for 20 to 30 seconds.',
    ],
    es: {
      name: 'Estiramiento de cuádriceps de pie',
      steps: [
        'Apóyate en una pierna, agarrado a una pared si lo necesitas.',
        'Coge el otro tobillo y acerca el talón al glúteo con las rodillas juntas.',
        'Mete un poco la cadera y aguanta de 20 a 30 segundos.',
      ],
    },
  }),
  stretch({
    slug: 'hip-flexor-stretch', name: 'Kneeling Hip Flexor Stretch', muscle: 'quadriceps', also: ['glutes'],
    steps: [
      'Kneel on one knee with the other foot flat in front of you.',
      'Squeeze the glute of the kneeling side and move your hips gently forward.',
      'Hold for 30 seconds without arching your back, then change sides.',
    ],
    es: {
      name: 'Estiramiento de flexores de cadera',
      steps: [
        'Apoya una rodilla en el suelo con el otro pie delante.',
        'Aprieta el glúteo del lado arrodillado y lleva la cadera suavemente hacia delante.',
        'Aguanta 30 segundos sin arquear la espalda y cambia de lado.',
      ],
    },
  }),
  stretch({
    slug: 'calf-stretch', name: 'Wall Calf Stretch', muscle: 'calves',
    steps: [
      'Put your hands on a wall and take one foot back with the heel down.',
      'Lean in with your back leg straight until the calf stretches.',
      'Hold for 30 seconds, then bend that knee a little to reach the lower part.',
    ],
    es: {
      name: 'Estiramiento de gemelos en pared',
      steps: [
        'Apoya las manos en una pared y lleva un pie atrás con el talón en el suelo.',
        'Inclínate con la pierna de atrás recta hasta estirar el gemelo.',
        'Aguanta 30 segundos y luego flexiona un poco la rodilla para llegar a la parte baja.',
      ],
    },
  }),
  stretch({
    slug: 'glute-stretch', name: 'Figure-Four Glute Stretch', muscle: 'glutes', also: ['abductors'],
    steps: [
      'Lie on your back and cross one ankle over the opposite knee.',
      'Pull the lower thigh towards you until the glute stretches.',
      'Keep your head down and hold for 30 seconds a side.',
    ],
    es: {
      name: 'Estiramiento de glúteos en cuatro',
      steps: [
        'Túmbate boca arriba y cruza un tobillo sobre la rodilla contraria.',
        'Acerca el muslo de abajo hacia ti hasta estirar el glúteo.',
        'Mantén la cabeza apoyada y aguanta 30 segundos por lado.',
      ],
    },
  }),
  stretch({
    slug: 'pigeon-stretch', name: 'Pigeon Stretch', muscle: 'glutes', also: ['adductors'],
    steps: [
      'From your hands and knees, bring one knee forward behind your wrist and slide the other leg back.',
      'Lower your hips evenly and put a cushion under them if they don’t reach the floor.',
      'Hold for 30 seconds and stop if your knee hurts.',
    ],
    es: {
      name: 'Estiramiento de la paloma',
      steps: [
        'A cuatro patas, lleva una rodilla hacia delante, detrás de la muñeca, y desliza la otra pierna atrás.',
        'Baja la cadera de forma pareja y pon un cojín debajo si no llega al suelo.',
        'Aguanta 30 segundos y para si te duele la rodilla.',
      ],
    },
  }),
  stretch({
    slug: 'butterfly-stretch', name: 'Butterfly Stretch', muscle: 'adductors',
    steps: [
      'Sit with the soles of your feet together and your knees out.',
      'Sit tall and let your knees sink. Don’t push them down with your hands.',
      'Hold for 30 seconds and lean forward a little for more.',
    ],
    es: {
      name: 'Estiramiento de la mariposa',
      steps: [
        'Siéntate con las plantas de los pies juntas y las rodillas hacia fuera.',
        'Siéntate erguido y deja caer las rodillas, sin empujarlas con las manos.',
        'Aguanta 30 segundos e inclínate un poco si quieres más.',
      ],
    },
  }),
  stretch({
    slug: 'childs-pose', name: 'Child’s Pose', muscle: 'lower-back', also: ['lats', 'glutes'],
    steps: [
      'Kneel, sit back on your heels and fold forward.',
      'Reach your arms in front of you and rest your forehead on the floor.',
      'Breathe slowly into your back for 30 seconds or more.',
    ],
    es: {
      name: 'Postura del niño',
      steps: [
        'Arrodíllate, siéntate sobre los talones e inclínate hacia delante.',
        'Estira los brazos al frente y apoya la frente en el suelo.',
        'Respira despacio hacia la espalda durante 30 segundos o más.',
      ],
    },
  }),
  stretch({
    slug: 'cat-cow', name: 'Cat-Cow Stretch', muscle: 'lower-back', also: ['abdominals', 'middle-back'],
    steps: [
      'Get on your hands and knees with a neutral back.',
      'Breathe out and round your back up, then breathe in and let your stomach drop as you look ahead.',
      'Move slowly between the two with your breath.',
    ],
    es: {
      name: 'Gato y vaca',
      steps: [
        'Ponte a cuatro patas con la espalda neutra.',
        'Suelta el aire y redondea la espalda. Luego toma aire, deja caer el abdomen y mira al frente.',
        'Pasa despacio de una posición a otra al ritmo de la respiración.',
      ],
    },
  }),
  stretch({
    slug: 'cobra-stretch', name: 'Cobra Stretch', muscle: 'abdominals', also: ['lower-back'],
    steps: [
      'Lie face down with your hands under your shoulders.',
      'Press your chest up gently and leave your hips on the floor.',
      'Hold for 15 to 30 seconds and go lower if your lower back pinches.',
    ],
    es: {
      name: 'Estiramiento de la cobra',
      steps: [
        'Túmbate boca abajo con las manos bajo los hombros.',
        'Sube el pecho con suavidad y deja la cadera en el suelo.',
        'Aguanta de 15 a 30 segundos y sube menos si te molesta la zona lumbar.',
      ],
    },
  }),
  stretch({
    slug: 'doorway-chest-stretch', name: 'Doorway Chest Stretch', muscle: 'chest', also: ['shoulders'],
    steps: [
      'Put your forearms on both sides of a doorway with your elbows at shoulder height.',
      'Step through with one foot until your chest stretches.',
      'Hold for 30 seconds with your ribs down.',
    ],
    es: {
      name: 'Estiramiento de pecho en el marco',
      steps: [
        'Apoya los antebrazos a ambos lados de una puerta con los codos a la altura de los hombros.',
        'Da un paso adelante hasta estirar el pecho.',
        'Aguanta 30 segundos sin sacar las costillas.',
      ],
    },
  }),
  stretch({
    slug: 'cross-body-shoulder-stretch', name: 'Cross-Body Shoulder Stretch', muscle: 'shoulders',
    steps: [
      'Bring one straight arm across your chest.',
      'Use the other arm to pull it closer, holding above the elbow.',
      'Keep your shoulder down and hold for 20 to 30 seconds a side.',
    ],
    es: {
      name: 'Estiramiento de hombro cruzado',
      steps: [
        'Cruza un brazo estirado por delante del pecho.',
        'Acércalo con el otro brazo, sujetando por encima del codo.',
        'Mantén el hombro abajo y aguanta de 20 a 30 segundos por lado.',
      ],
    },
  }),
  stretch({
    slug: 'overhead-triceps-stretch', name: 'Overhead Triceps Stretch', muscle: 'triceps', also: ['lats'],
    steps: [
      'Raise one arm and bend it so your hand reaches down your back.',
      'Take the elbow with your other hand and pull it gently behind your head.',
      'Hold for 20 to 30 seconds and change arms.',
    ],
    es: {
      name: 'Estiramiento de tríceps sobre la cabeza',
      steps: [
        'Sube un brazo y flexiónalo para que la mano baje por la espalda.',
        'Coge el codo con la otra mano y llévalo con suavidad detrás de la cabeza.',
        'Aguanta de 20 a 30 segundos y cambia de brazo.',
      ],
    },
  }),
  stretch({
    slug: 'neck-stretch', name: 'Side Neck Stretch', muscle: 'neck', also: ['traps'],
    steps: [
      'Sit tall and let one ear drop towards your shoulder.',
      'Rest your hand on your head without pulling.',
      'Hold for 20 seconds, breathe, and change sides.',
    ],
    es: {
      name: 'Estiramiento lateral de cuello',
      steps: [
        'Siéntate erguido y deja caer una oreja hacia el hombro.',
        'Apoya la mano en la cabeza sin tirar.',
        'Aguanta 20 segundos, respira y cambia de lado.',
      ],
    },
  }),
  stretch({
    slug: 'downward-dog', name: 'Downward Dog', muscle: 'hamstrings', also: ['calves', 'shoulders', 'lats'],
    steps: [
      'From your hands and knees, lift your hips up and back.',
      'Push the floor away and lengthen your back, with bent knees if your hamstrings are tight.',
      'Let your heels sink and hold for 30 seconds.',
    ],
    es: {
      name: 'Perro boca abajo',
      steps: [
        'A cuatro patas, lleva la cadera arriba y atrás.',
        'Empuja el suelo y alarga la espalda, con las rodillas flexionadas si tienes los isquios tensos.',
        'Deja bajar los talones y aguanta 30 segundos.',
      ],
    },
  }),
])

export const foamRoll = withEquipment('foam-roll', [
  stretch({
    slug: 'foam-roll-quads', name: 'Foam Roll Quads', muscle: 'quadriceps',
    steps: [
      'Lie face down with the roller under your thighs and your weight on your forearms.',
      'Roll slowly from above the knee to the hip.',
      'Stay on a tender spot for about 20 seconds and keep breathing.',
    ],
    es: {
      name: 'Rodillo en cuádriceps',
      steps: [
        'Túmbate boca abajo con el rodillo bajo los muslos y el peso en los antebrazos.',
        'Rueda despacio desde encima de la rodilla hasta la cadera.',
        'Quédate unos 20 segundos en un punto sensible y sigue respirando.',
      ],
    },
  }),
  stretch({
    slug: 'foam-roll-upper-back', name: 'Foam Roll Upper Back', muscle: 'middle-back', also: ['lats'],
    steps: [
      'Lie with the roller across your upper back, knees bent and hands behind your head.',
      'Lift your hips and roll between the middle and the top of your back.',
      'Don’t roll onto your lower back or your neck.',
    ],
    es: {
      name: 'Rodillo en la espalda alta',
      steps: [
        'Túmbate con el rodillo cruzado en la parte alta de la espalda, las rodillas flexionadas y las manos tras la cabeza.',
        'Levanta la cadera y rueda entre la mitad y la parte alta de la espalda.',
        'No pases el rodillo por la zona lumbar ni por el cuello.',
      ],
    },
  }),
])
