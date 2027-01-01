import { withEquipment } from './entry.ts'

export const cable = withEquipment('cable', [
  {
    slug: 'lat-pulldown', name: 'Lat Pulldown', muscle: 'lats', also: ['biceps', 'middle-back'],
    steps: [
      'Set the thigh pad so you can’t lift off, and grip the bar a little wider than your shoulders.',
      'Lean back slightly and pull the bar to your upper chest, driving your elbows down.',
      'Let it rise slowly until your arms are straight. Don’t pull it behind your neck.',
    ],
    es: {
      name: 'Jalón al pecho',
      steps: [
        'Ajusta el apoyo de los muslos para no levantarte y agarra la barra algo más ancho que los hombros.',
        'Inclínate un poco hacia atrás y lleva la barra a la parte alta del pecho, con los codos hacia abajo.',
        'Deja que suba despacio hasta estirar los brazos. No tires por detrás del cuello.',
      ],
    },
  },
  {
    slug: 'close-grip-lat-pulldown', name: 'Close-Grip Lat Pulldown', muscle: 'lats', also: ['biceps', 'middle-back'],
    steps: [
      'Attach the V handle and sit with your thighs locked under the pad.',
      'Pull the handle to your upper chest with your elbows close to your body.',
      'Return slowly to a full stretch overhead.',
    ],
    es: {
      name: 'Jalón al pecho agarre cerrado',
      steps: [
        'Pon el agarre en V y siéntate con los muslos sujetos.',
        'Lleva el agarre a la parte alta del pecho con los codos cerca del cuerpo.',
        'Vuelve despacio hasta el estiramiento completo arriba.',
      ],
    },
  },
  {
    slug: 'reverse-grip-lat-pulldown', name: 'Reverse-Grip Lat Pulldown', muscle: 'lats', also: ['biceps'],
    steps: [
      'Grip the bar at shoulder width with your palms facing you.',
      'Pull your elbows down in front of your body until the bar reaches your upper chest.',
      'Let your arms straighten slowly.',
    ],
    es: {
      name: 'Jalón al pecho agarre supino',
      steps: [
        'Agarra la barra a la anchura de los hombros con las palmas hacia ti.',
        'Lleva los codos abajo por delante del cuerpo hasta que la barra llegue a la parte alta del pecho.',
        'Deja que los brazos se estiren despacio.',
      ],
    },
  },
  {
    slug: 'straight-arm-pulldown', name: 'Straight-Arm Pulldown', muscle: 'lats', also: ['triceps', 'abdominals'],
    steps: [
      'Stand facing a high pulley, lean forward a little and hold the bar with almost straight arms.',
      'Pull the bar down to your thighs in an arc.',
      'Let it rise slowly to head height while your ribs stay down.',
    ],
    es: {
      name: 'Jalón con brazos rectos',
      steps: [
        'Ponte frente a una polea alta, inclínate un poco y sujeta la barra con los brazos casi rectos.',
        'Lleva la barra a los muslos en arco.',
        'Deja que suba despacio a la altura de la cabeza sin sacar las costillas.',
      ],
    },
  },
  {
    slug: 'seated-cable-row', name: 'Seated Cable Row', muscle: 'middle-back', also: ['lats', 'biceps'],
    steps: [
      'Sit tall with your knees slightly bent and hold the handle with straight arms.',
      'Pull it to your stomach and squeeze your shoulder blades together.',
      'Return slowly and keep your torso almost still.',
    ],
    es: {
      name: 'Remo sentado en polea',
      steps: [
        'Siéntate erguido con las rodillas algo flexionadas y sujeta el agarre con los brazos estirados.',
        'Llévalo al abdomen y junta las escápulas.',
        'Vuelve despacio con el torso casi quieto.',
      ],
    },
  },
  {
    slug: 'single-arm-cable-row', name: 'Single-Arm Cable Row', muscle: 'lats', also: ['middle-back', 'biceps'],
    steps: [
      'Hold a single handle in front of a low or middle pulley and brace your stomach.',
      'Pull your elbow back past your side without turning your torso.',
      'Reach forward slowly to stretch, then repeat on the other side.',
    ],
    es: {
      name: 'Remo en polea a una mano',
      steps: [
        'Sujeta un agarre frente a una polea baja o media y aprieta el abdomen.',
        'Lleva el codo atrás, más allá del costado, sin girar el torso.',
        'Estira el brazo despacio hacia delante y repite con el otro lado.',
      ],
    },
  },
  {
    slug: 'cable-fly', name: 'Cable Fly', muscle: 'chest', also: ['shoulders'],
    steps: [
      'Set both pulleys at about shoulder height and stand between them, one foot forward.',
      'Bring your hands together in front of your chest with your elbows slightly bent.',
      'Open your arms slowly until you feel a stretch.',
    ],
    es: {
      name: 'Cruce de poleas',
      steps: [
        'Pon las dos poleas a la altura de los hombros y colócate en medio con un pie adelantado.',
        'Junta las manos delante del pecho con los codos algo flexionados.',
        'Abre los brazos despacio hasta notar el estiramiento.',
      ],
    },
  },
  {
    slug: 'low-to-high-cable-fly', name: 'Low-to-High Cable Fly', muscle: 'chest', also: ['shoulders'],
    steps: [
      'Set both pulleys at the bottom and step forward with your palms facing up.',
      'Sweep your hands up and together to chin height.',
      'Lower them slowly along the same path.',
    ],
    es: {
      name: 'Cruce de poleas de abajo arriba',
      steps: [
        'Pon las dos poleas abajo y da un paso adelante con las palmas hacia arriba.',
        'Sube y junta las manos hasta la altura de la barbilla.',
        'Bájalas despacio por el mismo recorrido.',
      ],
    },
  },
  {
    slug: 'high-to-low-cable-fly', name: 'High-to-Low Cable Fly', muscle: 'chest', also: ['shoulders'],
    steps: [
      'Set both pulleys above your head and lean forward slightly.',
      'Bring your hands down and together in front of your hips.',
      'Return slowly until your hands are at chest height.',
    ],
    es: {
      name: 'Cruce de poleas de arriba abajo',
      steps: [
        'Pon las dos poleas por encima de la cabeza e inclínate un poco hacia delante.',
        'Baja y junta las manos delante de la cadera.',
        'Vuelve despacio hasta tener las manos a la altura del pecho.',
      ],
    },
  },
  {
    slug: 'face-pull', name: 'Face Pull', muscle: 'shoulders', also: ['traps', 'middle-back'],
    steps: [
      'Set a rope at face height and step back until your arms are straight.',
      'Pull the rope towards your forehead, moving your hands apart and your elbows high.',
      'Finish with your knuckles pointing back, pause, and return slowly.',
    ],
    es: {
      name: 'Face pull en polea',
      steps: [
        'Pon la cuerda a la altura de la cara y da un paso atrás hasta estirar los brazos.',
        'Lleva la cuerda hacia la frente separando las manos, con los codos altos.',
        'Termina con los nudillos hacia atrás, haz una pausa y vuelve despacio.',
      ],
    },
  },
  {
    slug: 'cable-rear-delt-fly', name: 'Cable Rear Delt Fly', muscle: 'shoulders', also: ['middle-back'],
    steps: [
      'Set the pulleys at shoulder height and take the left cable in your right hand and the right one in your left.',
      'Open your arms out to the sides with soft elbows.',
      'Return slowly until your hands cross in front of you.',
    ],
    es: {
      name: 'Pájaros en polea',
      steps: [
        'Pon las poleas a la altura de los hombros y coge el cable izquierdo con la mano derecha y el derecho con la izquierda.',
        'Abre los brazos hacia los lados con los codos algo flexionados.',
        'Vuelve despacio hasta que las manos se crucen delante de ti.',
      ],
    },
  },
  {
    slug: 'cable-lateral-raise', name: 'Cable Lateral Raise', muscle: 'shoulders', also: ['traps'],
    steps: [
      'Stand side-on to a low pulley and hold the handle with the far hand.',
      'Raise your arm out to the side up to shoulder height.',
      'Lower it slowly across your body, then change sides.',
    ],
    es: {
      name: 'Elevación lateral en polea',
      steps: [
        'Ponte de lado a una polea baja y sujeta el agarre con la mano más alejada.',
        'Sube el brazo hacia el lado hasta la altura del hombro.',
        'Bájalo despacio cruzando el cuerpo y cambia de lado.',
      ],
    },
  },
  {
    slug: 'cable-front-raise', name: 'Cable Front Raise', muscle: 'shoulders', also: ['chest'],
    steps: [
      'Stand with your back to a low pulley and hold the handle at your side.',
      'Raise your arm forward to shoulder height.',
      'Lower it slowly without leaning back.',
    ],
    es: {
      name: 'Elevación frontal en polea',
      steps: [
        'Ponte de espaldas a una polea baja con el agarre a un lado.',
        'Sube el brazo al frente hasta la altura del hombro.',
        'Bájalo despacio sin echarte atrás.',
      ],
    },
  },
  {
    slug: 'cable-external-rotation', name: 'Cable External Rotation', muscle: 'shoulders',
    steps: [
      'Set a pulley at elbow height, stand side-on and hold the handle with the far hand across your stomach.',
      'Keep your elbow at your side, bent at 90 degrees, and turn your forearm outwards.',
      'Return slowly. This is for small, clean reps with little weight.',
    ],
    es: {
      name: 'Rotación externa en polea',
      steps: [
        'Pon la polea a la altura del codo, colócate de lado y sujeta el agarre con la mano alejada delante del abdomen.',
        'Mantén el codo pegado al cuerpo y a 90 grados, y gira el antebrazo hacia fuera.',
        'Vuelve despacio. Busca repeticiones cortas y limpias con poco peso.',
      ],
    },
  },
  {
    slug: 'cable-curl', name: 'Cable Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Stand close to a low pulley and hold the bar with your palms up.',
      'Curl the bar to your chest with your elbows at your sides.',
      'Lower it slowly and keep the cable tight at the bottom.',
    ],
    es: {
      name: 'Curl de bíceps en polea',
      steps: [
        'Ponte cerca de una polea baja y sujeta la barra con las palmas hacia arriba.',
        'Lleva la barra al pecho con los codos pegados al cuerpo.',
        'Baja despacio y mantén el cable tenso abajo.',
      ],
    },
  },
  {
    slug: 'bayesian-cable-curl', name: 'Bayesian Cable Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Stand with your back to a low pulley and hold the handle so your arm is pulled slightly behind you.',
      'Curl up without bringing your elbow forward.',
      'Lower slowly to a full stretch, then change arms.',
    ],
    es: {
      name: 'Curl bayesiano en polea',
      steps: [
        'Ponte de espaldas a una polea baja y sujeta el agarre de modo que el brazo quede algo por detrás.',
        'Flexiona el codo sin adelantarlo.',
        'Baja despacio hasta el estiramiento completo y cambia de brazo.',
      ],
    },
  },
  {
    slug: 'cable-hammer-curl', name: 'Cable Hammer Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Attach a rope to a low pulley and hold it with your palms facing each other.',
      'Curl the rope up without moving your elbows.',
      'Lower slowly until your arms are straight.',
    ],
    es: {
      name: 'Curl martillo en polea con cuerda',
      steps: [
        'Pon una cuerda en la polea baja y sujétala con las palmas enfrentadas.',
        'Sube la cuerda sin mover los codos.',
        'Baja despacio hasta estirar los brazos.',
      ],
    },
  },
  {
    slug: 'triceps-pushdown', name: 'Triceps Pushdown', muscle: 'triceps',
    steps: [
      'Stand at a high pulley with your elbows at your sides and your hands at chest height.',
      'Push the bar down until your arms are straight.',
      'Let it come up slowly to chest height without moving your elbows.',
    ],
    es: {
      name: 'Extensión de tríceps en polea',
      steps: [
        'Ponte frente a una polea alta con los codos pegados al cuerpo y las manos a la altura del pecho.',
        'Empuja la barra hacia abajo hasta estirar los brazos.',
        'Deja que suba despacio a la altura del pecho sin mover los codos.',
      ],
    },
  },
  {
    slug: 'rope-pushdown', name: 'Triceps Rope Pushdown', muscle: 'triceps',
    steps: [
      'Hold the ends of the rope with your elbows at your sides.',
      'Push down and spread the rope apart at the bottom.',
      'Return slowly until your forearms are just above parallel with the floor.',
    ],
    es: {
      name: 'Extensión de tríceps con cuerda',
      steps: [
        'Sujeta los extremos de la cuerda con los codos pegados al cuerpo.',
        'Empuja hacia abajo y separa la cuerda al final.',
        'Vuelve despacio hasta que los antebrazos queden algo por encima de la horizontal.',
      ],
    },
  },
  {
    slug: 'single-arm-triceps-pushdown', name: 'Single-Arm Triceps Pushdown', muscle: 'triceps',
    steps: [
      'Hold a single handle from a high pulley with your elbow at your side.',
      'Straighten your arm down and squeeze.',
      'Return slowly and finish one arm before the other.',
    ],
    es: {
      name: 'Extensión de tríceps en polea a una mano',
      steps: [
        'Sujeta un agarre de la polea alta con el codo pegado al cuerpo.',
        'Estira el brazo hacia abajo y aprieta.',
        'Vuelve despacio y termina un brazo antes de pasar al otro.',
      ],
    },
  },
  {
    slug: 'cable-overhead-triceps-extension', name: 'Cable Overhead Triceps Extension', muscle: 'triceps', also: ['shoulders'],
    steps: [
      'Hold a rope with your back to the pulley, lean forward and keep your elbows beside your head.',
      'Straighten your arms forward and up.',
      'Bend your elbows slowly until you feel a stretch.',
    ],
    es: {
      name: 'Extensión de tríceps sobre la cabeza en polea',
      steps: [
        'Sujeta la cuerda de espaldas a la polea, inclínate y mantén los codos junto a la cabeza.',
        'Estira los brazos hacia delante y arriba.',
        'Flexiona los codos despacio hasta notar el estiramiento.',
      ],
    },
  },
  {
    slug: 'cable-crunch', name: 'Cable Crunch', muscle: 'abdominals',
    steps: [
      'Kneel in front of a high pulley and hold the rope beside your head.',
      'Curl your elbows towards your thighs by rounding your upper back.',
      'Keep your hips still and come up slowly.',
    ],
    es: {
      name: 'Crunch en polea',
      steps: [
        'Arrodíllate frente a una polea alta y sujeta la cuerda junto a la cabeza.',
        'Lleva los codos hacia los muslos redondeando la parte alta de la espalda.',
        'Mantén la cadera quieta y sube despacio.',
      ],
    },
  },
  {
    slug: 'pallof-press', name: 'Pallof Press', muscle: 'abdominals', also: ['shoulders'],
    steps: [
      'Stand side-on to a pulley at chest height and hold the handle with both hands at your chest.',
      'Press your hands straight out and hold for two seconds without letting the cable turn you.',
      'Bring them back slowly. Work both sides.',
    ],
    es: {
      name: 'Press Pallof',
      steps: [
        'Ponte de lado a una polea a la altura del pecho y sujeta el agarre con las dos manos en el pecho.',
        'Estira los brazos al frente y aguanta dos segundos sin que el cable te gire.',
        'Vuelve despacio. Trabaja los dos lados.',
      ],
    },
  },
  {
    slug: 'cable-wood-chop', name: 'Cable Wood Chop', muscle: 'abdominals', also: ['shoulders'],
    steps: [
      'Stand side-on to a high pulley and hold the handle with both hands.',
      'Pull it down and across to the opposite hip, turning your torso and back foot together.',
      'Return with control and do the same number on the other side.',
    ],
    es: {
      name: 'Leñador en polea',
      steps: [
        'Ponte de lado a una polea alta y sujeta el agarre con las dos manos.',
        'Llévalo abajo y en diagonal a la cadera contraria, girando a la vez el torso y el pie de atrás.',
        'Vuelve con control y haz las mismas repeticiones al otro lado.',
      ],
    },
  },
  {
    slug: 'cable-pull-through', name: 'Cable Pull-Through', muscle: 'glutes', also: ['hamstrings', 'lower-back'],
    steps: [
      'Stand with your back to a low pulley and hold the rope between your legs.',
      'Push your hips back with a flat back until your hamstrings are stretched.',
      'Drive your hips forward to stand tall. Your arms only hold the rope.',
    ],
    es: {
      name: 'Pull-through en polea',
      steps: [
        'Ponte de espaldas a una polea baja y sujeta la cuerda entre las piernas.',
        'Lleva la cadera atrás con la espalda recta hasta estirar los isquios.',
        'Lleva la cadera adelante hasta quedar erguido. Los brazos solo sujetan la cuerda.',
      ],
    },
  },
  {
    slug: 'cable-glute-kickback', name: 'Cable Glute Kickback', muscle: 'glutes', also: ['hamstrings'],
    steps: [
      'Fasten the strap to one ankle and face the low pulley, holding on to the machine.',
      'Move your leg straight back until your glute is fully squeezed.',
      'Return slowly without arching your lower back.',
    ],
    es: {
      name: 'Patada de glúteo en polea',
      steps: [
        'Ponte la tobillera y colócate frente a la polea baja, agarrado a la máquina.',
        'Lleva la pierna hacia atrás hasta apretar del todo el glúteo.',
        'Vuelve despacio sin arquear la zona lumbar.',
      ],
    },
  },
  {
    slug: 'cable-hip-abduction', name: 'Cable Hip Abduction', muscle: 'abductors', also: ['glutes'],
    steps: [
      'Fasten the strap to the ankle furthest from a low pulley and hold on to the machine.',
      'Move that leg out to the side without leaning your torso.',
      'Bring it back slowly and change legs.',
    ],
    es: {
      name: 'Abducción de cadera en polea',
      steps: [
        'Ponte la tobillera en la pierna más alejada de la polea baja y agárrate a la máquina.',
        'Lleva esa pierna hacia el lado sin inclinar el torso.',
        'Vuelve despacio y cambia de pierna.',
      ],
    },
  },
])
