import { withEquipment } from './entry.ts'

export const kettlebell = withEquipment('kettlebells', [
  {
    slug: 'kettlebell-swing', name: 'Kettlebell Swing', muscle: 'glutes', also: ['hamstrings', 'lower-back', 'abdominals'],
    steps: [
      'Stand with the kettlebell about 30 cm in front of you and hinge down to grip it with a flat back.',
      'Hike it back between your legs, close to your hips.',
      'Snap your hips forward so the bell floats to chest height. Your arms only guide it.',
      'Let it fall back and hinge again. This is a hinge, not a squat.',
    ],
    es: {
      name: 'Swing con kettlebell',
      steps: [
        'Ponte con la kettlebell unos 30 cm por delante e inclínate desde la cadera para agarrarla con la espalda recta.',
        'Llévala atrás entre las piernas, cerca de la cadera.',
        'Extiende la cadera con fuerza para que suba hasta el pecho. Los brazos solo la guían.',
        'Deja que baje y vuelve a llevar la cadera atrás. Es una bisagra de cadera, no una sentadilla.',
      ],
    },
  },
  {
    slug: 'kettlebell-deadlift', name: 'Kettlebell Deadlift', muscle: 'hamstrings', also: ['glutes', 'lower-back'],
    steps: [
      'Stand with the kettlebell between your ankles.',
      'Push your hips back, keep your back flat and grip the handle with both hands.',
      'Stand up by driving your hips forward, then lower it to the same spot.',
    ],
    es: {
      name: 'Peso muerto con kettlebell',
      steps: [
        'Ponte con la kettlebell entre los tobillos.',
        'Lleva la cadera atrás, mantén la espalda recta y agarra el asa con las dos manos.',
        'Sube llevando la cadera adelante y bájala al mismo punto.',
      ],
    },
  },
  {
    slug: 'kettlebell-clean', name: 'Kettlebell Clean', muscle: 'glutes', also: ['hamstrings', 'shoulders', 'forearms'],
    steps: [
      'Start as in a one-hand swing.',
      'As the bell rises, keep your elbow close and pull it up along your body.',
      'Slide your hand through the handle so the bell rolls softly onto your forearm at chest height.',
    ],
    es: {
      name: 'Cargada con kettlebell',
      steps: [
        'Empieza como en un swing a una mano.',
        'Cuando suba la kettlebell, mantén el codo cerca y guíala pegada al cuerpo.',
        'Mete la mano por el asa para que se apoye suave en el antebrazo a la altura del pecho.',
      ],
    },
  },
  {
    slug: 'kettlebell-snatch', name: 'Kettlebell Snatch', muscle: 'shoulders', also: ['glutes', 'hamstrings', 'traps'], category: 'olympic-weightlifting',
    steps: [
      'Swing the bell back with one hand and drive your hips forward hard.',
      'Keep it close as it rises and punch your hand up before it flips over.',
      'Lock your arm overhead, then let it drop into the next swing. Master swings and cleans first.',
    ],
    es: {
      name: 'Arrancada con kettlebell',
      steps: [
        'Lleva la kettlebell atrás con una mano y extiende la cadera con fuerza.',
        'Mantenla cerca al subir y lanza la mano hacia arriba antes de que dé la vuelta.',
        'Bloquea el brazo arriba y deja que caiga al siguiente swing. Domina antes el swing y la cargada.',
      ],
    },
  },
  {
    slug: 'kettlebell-press', name: 'Kettlebell Press', muscle: 'shoulders', also: ['triceps', 'abdominals'],
    steps: [
      'Hold the bell at your shoulder with your wrist straight and your elbow close to your ribs.',
      'Squeeze your glutes and press until your arm is straight beside your ear.',
      'Lower it slowly to the shoulder and change sides.',
    ],
    es: {
      name: 'Press con kettlebell',
      steps: [
        'Sujeta la kettlebell en el hombro con la muñeca recta y el codo cerca de las costillas.',
        'Aprieta los glúteos y empuja hasta estirar el brazo junto a la oreja.',
        'Bájala despacio al hombro y cambia de lado.',
      ],
    },
  },
  {
    slug: 'kettlebell-row', name: 'Kettlebell Row', muscle: 'lats', also: ['middle-back', 'biceps'],
    steps: [
      'Take a long stance, lean forward and rest your free forearm on your front thigh.',
      'Pull the kettlebell to your hip.',
      'Lower it until your arm is straight and keep your shoulders level.',
    ],
    es: {
      name: 'Remo con kettlebell',
      steps: [
        'Da una zancada larga, inclínate y apoya el antebrazo libre en el muslo de delante.',
        'Lleva la kettlebell a la cadera.',
        'Bájala hasta estirar el brazo y mantén los hombros nivelados.',
      ],
    },
  },
  {
    slug: 'kettlebell-front-squat', name: 'Kettlebell Front Squat', muscle: 'quadriceps', also: ['glutes', 'abdominals'],
    steps: [
      'Hold one or two kettlebells at your shoulders with your wrists straight.',
      'Squat down with your chest up and your stomach tight.',
      'Stand up without letting the bells pull you forward.',
    ],
    es: {
      name: 'Sentadilla frontal con kettlebell',
      steps: [
        'Sujeta una o dos kettlebells en los hombros con las muñecas rectas.',
        'Baja con el pecho alto y el abdomen apretado.',
        'Sube sin que el peso te lleve hacia delante.',
      ],
    },
  },
  {
    slug: 'turkish-get-up', name: 'Turkish Get-Up', muscle: 'shoulders', also: ['abdominals', 'glutes', 'triceps'],
    steps: [
      'Lie on your back and press a kettlebell up with one hand, with the knee on that side bent.',
      'Roll onto your opposite elbow, then your hand, with your eyes on the bell.',
      'Lift your hips, sweep the straight leg under you and kneel, then stand up.',
      'Reverse every step to lie down again. Learn it with a shoe balanced on your fist.',
    ],
    es: {
      name: 'Levantamiento turco',
      steps: [
        'Túmbate boca arriba y empuja una kettlebell con una mano, con la rodilla de ese lado flexionada.',
        'Apóyate en el codo contrario y luego en la mano, sin dejar de mirar la kettlebell.',
        'Sube la cadera, pasa la pierna recta por debajo hasta arrodillarte y ponte de pie.',
        'Deshaz cada paso para volver a tumbarte. Apréndelo con una zapatilla sobre el puño.',
      ],
    },
  },
  {
    slug: 'kettlebell-windmill', name: 'Kettlebell Windmill', muscle: 'abdominals', also: ['shoulders', 'hamstrings'],
    steps: [
      'Hold a light kettlebell overhead and turn both feet slightly away from that side.',
      'Push your hip out under the bell and slide your free hand down your leg.',
      'Keep your eyes on the bell and stand up the same way.',
    ],
    es: {
      name: 'Molino con kettlebell',
      steps: [
        'Sujeta una kettlebell ligera por encima de la cabeza y gira un poco los pies hacia el lado contrario.',
        'Saca la cadera bajo la kettlebell y desliza la mano libre por la pierna.',
        'No apartes la vista de la kettlebell y sube de la misma manera.',
      ],
    },
  },
  {
    slug: 'kettlebell-halo', name: 'Kettlebell Halo', muscle: 'shoulders', also: ['triceps', 'abdominals'],
    steps: [
      'Hold a light kettlebell upside down by the sides of its handle in front of your chest.',
      'Circle it slowly around your head, close to your hair.',
      'Keep your ribs down and change direction each rep.',
    ],
    es: {
      name: 'Halo con kettlebell',
      steps: [
        'Sujeta una kettlebell ligera del revés por los lados del asa, delante del pecho.',
        'Hazla girar despacio alrededor de la cabeza, cerca del pelo.',
        'Mantén las costillas abajo y cambia de sentido en cada repetición.',
      ],
    },
  },
])

export const band = withEquipment('bands', [
  {
    slug: 'band-pull-apart', name: 'Band Pull-Apart', muscle: 'shoulders', also: ['middle-back', 'traps'], tracking: 'reps',
    steps: [
      'Hold a light band in front of you at shoulder height with straight arms.',
      'Pull your hands apart until the band touches your chest.',
      'Return slowly and keep your shoulders away from your ears.',
    ],
    es: {
      name: 'Aperturas con banda',
      steps: [
        'Sujeta una banda ligera delante de ti a la altura de los hombros con los brazos rectos.',
        'Separa las manos hasta que la banda toque el pecho.',
        'Vuelve despacio y mantén los hombros lejos de las orejas.',
      ],
    },
  },
  {
    slug: 'band-face-pull', name: 'Band Face Pull', muscle: 'shoulders', also: ['traps', 'middle-back'], tracking: 'reps',
    steps: [
      'Anchor the band at face height and check that it can’t slip.',
      'Pull it towards your forehead with high elbows and spread your hands.',
      'Return slowly to straight arms.',
    ],
    es: {
      name: 'Face pull con banda',
      steps: [
        'Ancla la banda a la altura de la cara y comprueba que no se suelte.',
        'Llévala hacia la frente con los codos altos y separa las manos.',
        'Vuelve despacio hasta estirar los brazos.',
      ],
    },
  },
  {
    slug: 'band-row', name: 'Band Row', muscle: 'middle-back', also: ['lats', 'biceps'], tracking: 'reps',
    steps: [
      'Loop the band around a post, or around your feet while sitting.',
      'Pull your hands to your ribs and squeeze your shoulder blades together.',
      'Let the band shorten slowly.',
    ],
    es: {
      name: 'Remo con banda',
      steps: [
        'Pasa la banda por un poste, o por los pies si estás sentado.',
        'Lleva las manos a las costillas y junta las escápulas.',
        'Deja que la banda se acorte despacio.',
      ],
    },
  },
  {
    slug: 'band-chest-press', name: 'Band Chest Press', muscle: 'chest', also: ['triceps', 'shoulders'], tracking: 'reps',
    steps: [
      'Anchor the band behind you at chest height and hold an end in each hand.',
      'Step forward with one foot and press until your arms are straight.',
      'Return slowly until your hands are beside your chest.',
    ],
    es: {
      name: 'Press de pecho con banda',
      steps: [
        'Ancla la banda detrás de ti a la altura del pecho y sujeta un extremo con cada mano.',
        'Adelanta un pie y empuja hasta estirar los brazos.',
        'Vuelve despacio hasta tener las manos junto al pecho.',
      ],
    },
  },
  {
    slug: 'band-shoulder-press', name: 'Band Shoulder Press', muscle: 'shoulders', also: ['triceps'], tracking: 'reps',
    steps: [
      'Stand on the band and hold it at your shoulders.',
      'Press overhead until your arms are straight.',
      'Lower slowly against the pull of the band.',
    ],
    es: {
      name: 'Press de hombros con banda',
      steps: [
        'Pisa la banda y sujétala a la altura de los hombros.',
        'Empuja por encima de la cabeza hasta estirar los brazos.',
        'Baja despacio resistiendo la banda.',
      ],
    },
  },
  {
    slug: 'band-curl', name: 'Band Curl', muscle: 'biceps', also: ['forearms'], tracking: 'reps',
    steps: [
      'Stand on the band and hold an end in each hand, palms forward.',
      'Curl your hands to your shoulders with your elbows still.',
      'Lower slowly. Stand with your feet wider to make it harder.',
    ],
    es: {
      name: 'Curl de bíceps con banda',
      steps: [
        'Pisa la banda y sujeta un extremo con cada mano, con las palmas al frente.',
        'Lleva las manos a los hombros sin mover los codos.',
        'Baja despacio. Separa más los pies para hacerlo más difícil.',
      ],
    },
  },
  {
    slug: 'band-triceps-pushdown', name: 'Band Triceps Pushdown', muscle: 'triceps', tracking: 'reps',
    steps: [
      'Hang the band from a high, fixed point.',
      'Keep your elbows at your sides and push your hands down until your arms are straight.',
      'Return slowly to chest height.',
    ],
    es: {
      name: 'Extensión de tríceps con banda',
      steps: [
        'Cuelga la banda de un punto alto y fijo.',
        'Mantén los codos pegados al cuerpo y empuja hacia abajo hasta estirar los brazos.',
        'Vuelve despacio a la altura del pecho.',
      ],
    },
  },
  {
    slug: 'band-squat', name: 'Band Squat', muscle: 'quadriceps', also: ['glutes'], tracking: 'reps',
    steps: [
      'Stand on the band with your feet shoulder width apart and hold it at your shoulders.',
      'Squat down with your chest up.',
      'Stand up against the band and keep your knees in line with your toes.',
    ],
    es: {
      name: 'Sentadilla con banda',
      steps: [
        'Pisa la banda con los pies a la anchura de los hombros y sujétala en los hombros.',
        'Baja con el pecho alto.',
        'Sube contra la banda con las rodillas alineadas con los pies.',
      ],
    },
  },
  {
    slug: 'band-lateral-walk', name: 'Lateral Band Walk', muscle: 'abductors', also: ['glutes'], tracking: 'reps',
    steps: [
      'Put a short band around your legs, above your knees or at your ankles, and bend your knees a little.',
      'Step sideways without letting the band pull your feet together.',
      'Take the same number of steps back the other way.',
    ],
    es: {
      name: 'Caminata lateral con banda',
      steps: [
        'Ponte una banda corta por encima de las rodillas o en los tobillos y flexiona un poco las rodillas.',
        'Da pasos hacia un lado sin dejar que la banda te junte los pies.',
        'Vuelve con los mismos pasos hacia el otro lado.',
      ],
    },
  },
  {
    slug: 'band-assisted-pull-up', name: 'Band-Assisted Pull-Up', muscle: 'lats', also: ['biceps', 'middle-back'], tracking: 'reps',
    steps: [
      'Loop a strong band over the bar and place one foot or knee in it with care.',
      'Pull up until your chin is over the bar.',
      'Lower slowly. Use a thinner band as you get stronger.',
    ],
    es: {
      name: 'Dominadas asistidas con banda',
      steps: [
        'Pasa una banda fuerte por la barra y mete con cuidado un pie o una rodilla.',
        'Sube hasta pasar la barbilla por la barra.',
        'Baja despacio. Usa una banda más fina a medida que ganes fuerza.',
      ],
    },
  },
])

export const medicineBall = withEquipment('medicine-ball', [
  {
    slug: 'medicine-ball-slam', name: 'Medicine Ball Slam', muscle: 'abdominals', also: ['lats', 'shoulders'], category: 'plyometrics', tracking: 'reps',
    steps: [
      'Lift a slam ball overhead and stretch tall.',
      'Throw it at the floor in front of your feet as hard as you can, bending your hips and knees.',
      'Pick it up with a flat back. Use a ball that doesn’t bounce.',
    ],
    es: {
      name: 'Lanzamiento de balón al suelo',
      steps: [
        'Sube el balón por encima de la cabeza y estírate.',
        'Lánzalo al suelo delante de los pies con todas tus fuerzas, flexionando cadera y rodillas.',
        'Recógelo con la espalda recta. Usa un balón que no rebote.',
      ],
    },
  },
  {
    slug: 'wall-ball', name: 'Wall Ball', muscle: 'quadriceps', also: ['shoulders', 'glutes'],
    steps: [
      'Stand facing a wall at arm’s length and hold the ball at your chest.',
      'Squat down, then stand up fast and throw the ball at a high target.',
      'Catch it with soft arms and go straight into the next squat.',
    ],
    es: {
      name: 'Lanzamiento de balón a la pared',
      steps: [
        'Ponte frente a una pared, a un brazo de distancia, con el balón en el pecho.',
        'Baja en sentadilla, sube rápido y lanza el balón a un punto alto.',
        'Recógelo con los brazos blandos y enlaza con la siguiente sentadilla.',
      ],
    },
  },
])

export const exerciseBall = withEquipment('exercise-ball', [
  {
    slug: 'stability-ball-leg-curl', name: 'Stability Ball Leg Curl', muscle: 'hamstrings', also: ['glutes'], tracking: 'reps',
    steps: [
      'Lie on your back with your heels on the ball and lift your hips.',
      'Pull the ball towards you with your heels without dropping your hips.',
      'Roll it out slowly until your legs are straight.',
    ],
    es: {
      name: 'Curl femoral con fitball',
      steps: [
        'Túmbate boca arriba con los talones en el balón y sube la cadera.',
        'Acerca el balón con los talones sin bajar la cadera.',
        'Aléjalo despacio hasta estirar las piernas.',
      ],
    },
  },
  {
    slug: 'stability-ball-crunch', name: 'Stability Ball Crunch', muscle: 'abdominals', tracking: 'reps',
    steps: [
      'Sit on the ball and walk your feet forward until your lower back rests on it.',
      'Curl your ribs towards your hips.',
      'Lower slowly over the ball to a light stretch.',
    ],
    es: {
      name: 'Crunch con fitball',
      steps: [
        'Siéntate en el balón y avanza los pies hasta apoyar la zona lumbar.',
        'Acerca las costillas a la cadera.',
        'Baja despacio sobre el balón hasta un ligero estiramiento.',
      ],
    },
  },
])

export const other = withEquipment('other', [
  {
    slug: 'ab-wheel-rollout', name: 'Ab Wheel Rollout', muscle: 'abdominals', also: ['lats', 'shoulders'], tracking: 'reps',
    steps: [
      'Kneel on a mat and hold the wheel under your shoulders with your stomach tight.',
      'Roll forward only as far as you can without your lower back sagging.',
      'Pull back with your stomach, not your hips.',
    ],
    es: {
      name: 'Rueda abdominal',
      steps: [
        'Arrodíllate en una esterilla y sujeta la rueda bajo los hombros con el abdomen apretado.',
        'Rueda hacia delante solo hasta donde no se hunda la zona lumbar.',
        'Vuelve tirando con el abdomen, no con la cadera.',
      ],
    },
  },
  {
    slug: 'box-jump', name: 'Box Jump', muscle: 'quadriceps', also: ['glutes', 'calves'], category: 'plyometrics', tracking: 'reps',
    steps: [
      'Stand a short step away from a stable box.',
      'Swing your arms and jump, landing softly with both feet fully on the box.',
      'Stand up, then step down one foot at a time.',
    ],
    es: {
      name: 'Salto al cajón',
      steps: [
        'Ponte a un paso corto de un cajón estable.',
        'Balancea los brazos y salta, cayendo suave con los dos pies enteros en el cajón.',
        'Ponte erguido y baja un pie cada vez.',
      ],
    },
  },
  {
    slug: 'sled-push', name: 'Sled Push', muscle: 'quadriceps', also: ['glutes', 'calves', 'hamstrings'], category: 'strongman', tracking: 'time_weight',
    steps: [
      'Hold the posts with straight arms and lean in until your body is at about 45 degrees.',
      'Drive with short, strong steps and keep your back flat.',
      'Push for the planned time, then rest fully.',
    ],
    es: {
      name: 'Empuje de trineo',
      steps: [
        'Sujeta los postes con los brazos rectos e inclínate hasta unos 45 grados.',
        'Empuja con pasos cortos y fuertes y la espalda recta.',
        'Empuja el tiempo previsto y descansa por completo.',
      ],
    },
  },
  {
    slug: 'sled-pull', name: 'Sled Pull', muscle: 'middle-back', also: ['hamstrings', 'quadriceps', 'forearms'], category: 'strongman', tracking: 'time_weight',
    steps: [
      'Attach straps to the sled and face it with your arms straight.',
      'Sit back a little and walk backwards with steady steps.',
      'Keep the straps tight and check that the way behind you is clear.',
    ],
    es: {
      name: 'Arrastre de trineo',
      steps: [
        'Engancha las correas al trineo y ponte de cara a él con los brazos rectos.',
        'Siéntate un poco hacia atrás y camina de espaldas con pasos firmes.',
        'Mantén las correas tensas y comprueba que el camino detrás está libre.',
      ],
    },
  },
  {
    slug: 'plate-front-raise', name: 'Plate Front Raise', muscle: 'shoulders', also: ['chest'],
    steps: [
      'Hold a weight plate with both hands in front of your thighs.',
      'Raise it to eye height with almost straight arms.',
      'Lower it slowly without swinging.',
    ],
    es: {
      name: 'Elevación frontal con disco',
      steps: [
        'Sujeta un disco con las dos manos delante de los muslos.',
        'Súbelo a la altura de los ojos con los brazos casi rectos.',
        'Bájalo despacio sin balancearte.',
      ],
    },
  },
  {
    slug: 'plate-pinch', name: 'Plate Pinch Hold', muscle: 'forearms', tracking: 'time_weight',
    steps: [
      'Put two plates together with the smooth sides out.',
      'Pinch them between your thumb and fingers and stand tall.',
      'Hold, and put them down before they slip. Keep your toes out of the way.',
    ],
    es: {
      name: 'Agarre de pinza con discos',
      steps: [
        'Junta dos discos con las caras lisas hacia fuera.',
        'Sujétalos entre el pulgar y los dedos y ponte erguido.',
        'Aguanta y déjalos antes de que se resbalen. Aparta los pies.',
      ],
    },
  },
  {
    slug: 'neck-curl', name: 'Neck Curl', muscle: 'neck',
    steps: [
      'Lie on a bench with your head past the end and hold a light plate on a towel on your forehead.',
      'Let your head go back a little, then curl your chin to your chest.',
      'Move slowly and start with very little weight.',
    ],
    es: {
      name: 'Flexión de cuello',
      steps: [
        'Túmbate en un banco con la cabeza fuera y sujeta un disco ligero sobre una toalla en la frente.',
        'Deja ir la cabeza un poco atrás y lleva la barbilla al pecho.',
        'Muévete despacio y empieza con muy poco peso.',
      ],
    },
  },
  {
    slug: 'neck-extension', name: 'Neck Extension', muscle: 'neck', also: ['traps'],
    steps: [
      'Lie face down with your head past the end of a bench and hold a light plate on the back of your head.',
      'Lower your head slowly.',
      'Raise it until it is level with your back and no higher.',
    ],
    es: {
      name: 'Extensión de cuello',
      steps: [
        'Túmbate boca abajo con la cabeza fuera del banco y sujeta un disco ligero detrás de la cabeza.',
        'Baja la cabeza despacio.',
        'Súbela hasta la altura de la espalda, no más.',
      ],
    },
  },
])
