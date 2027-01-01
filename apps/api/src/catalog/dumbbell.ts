import { withEquipment } from './entry.ts'

export const dumbbell = withEquipment('dumbbell', [
  {
    slug: 'dumbbell-bench-press', name: 'Dumbbell Bench Press', muscle: 'chest', also: ['triceps', 'shoulders'],
    steps: [
      'Sit with the dumbbells on your thighs, then lie back and bring them to the sides of your chest.',
      'Press them up over your shoulders without banging them together.',
      'Lower them slowly until you feel a stretch in your chest, elbows at about 45 degrees.',
    ],
    es: {
      name: 'Press de banca con mancuernas',
      steps: [
        'Siéntate con las mancuernas en los muslos, túmbate y llévalas a los lados del pecho.',
        'Empújalas hasta tenerlas sobre los hombros sin chocarlas.',
        'Bájalas despacio hasta notar el estiramiento en el pecho, con los codos a unos 45 grados.',
      ],
    },
  },
  {
    slug: 'incline-dumbbell-press', name: 'Incline Dumbbell Press', muscle: 'chest', also: ['shoulders', 'triceps'],
    steps: [
      'Set the bench to about 30 degrees and hold the dumbbells at your upper chest.',
      'Press up until the dumbbells are over your shoulders.',
      'Lower them under control and keep your shoulder blades against the bench.',
    ],
    es: {
      name: 'Press inclinado con mancuernas',
      steps: [
        'Pon el banco a unos 30 grados y sujeta las mancuernas a la altura de la parte alta del pecho.',
        'Empuja hasta tener las mancuernas sobre los hombros.',
        'Baja con control y mantén las escápulas pegadas al banco.',
      ],
    },
  },
  {
    slug: 'decline-dumbbell-press', name: 'Decline Dumbbell Press', muscle: 'chest', also: ['triceps', 'shoulders'],
    steps: [
      'Secure your legs, then lie back with the dumbbells held close to your chest.',
      'Press them up over your lower chest.',
      'Lower them slowly with your elbows slightly tucked. Ask for help with heavy dumbbells.',
    ],
    es: {
      name: 'Press declinado con mancuernas',
      steps: [
        'Asegura las piernas y túmbate con las mancuernas cerca del pecho.',
        'Empújalas sobre la parte baja del pecho.',
        'Baja despacio con los codos algo recogidos. Pide ayuda con mancuernas pesadas.',
      ],
    },
  },
  {
    slug: 'dumbbell-floor-press', name: 'Dumbbell Floor Press', muscle: 'chest', also: ['triceps', 'shoulders'],
    steps: [
      'Lie on the floor with your knees bent and the dumbbells over your shoulders.',
      'Lower them until your upper arms rest lightly on the floor.',
      'Pause, then press back up. The short range is easy on sore shoulders.',
    ],
    es: {
      name: 'Press en el suelo con mancuernas',
      steps: [
        'Túmbate en el suelo con las rodillas flexionadas y las mancuernas sobre los hombros.',
        'Bájalas hasta apoyar suavemente los brazos en el suelo.',
        'Haz una pausa y empuja. El recorrido corto es amable con los hombros molestos.',
      ],
    },
  },
  {
    slug: 'dumbbell-squeeze-press', name: 'Dumbbell Squeeze Press', muscle: 'chest', also: ['triceps', 'shoulders'],
    steps: [
      'Lie on a bench and hold two dumbbells pressed against each other over your chest.',
      'Keep squeezing them together while you lower them to your breastbone.',
      'Press up without easing the squeeze.',
    ],
    es: {
      name: 'Press apretando mancuernas',
      steps: [
        'Túmbate en un banco y sujeta dos mancuernas pegadas entre sí sobre el pecho.',
        'Sigue apretándolas una contra otra mientras las bajas al esternón.',
        'Empuja hacia arriba sin aflojar la presión.',
      ],
    },
  },
  {
    slug: 'dumbbell-fly', name: 'Dumbbell Fly', muscle: 'chest', also: ['shoulders'],
    steps: [
      'Lie on a bench with the dumbbells over your chest, palms facing each other and elbows slightly bent.',
      'Open your arms in a wide arc until you feel your chest stretch.',
      'Bring them back along the same arc without changing the bend in your elbows.',
    ],
    es: {
      name: 'Aperturas con mancuernas',
      steps: [
        'Túmbate en un banco con las mancuernas sobre el pecho, las palmas enfrentadas y los codos algo flexionados.',
        'Abre los brazos en un arco amplio hasta notar que se estira el pecho.',
        'Ciérralos por el mismo arco sin cambiar la flexión de los codos.',
      ],
    },
  },
  {
    slug: 'incline-dumbbell-fly', name: 'Incline Dumbbell Fly', muscle: 'chest', also: ['shoulders'],
    steps: [
      'Set the bench to about 30 degrees and hold light dumbbells over your upper chest.',
      'Open your arms with soft elbows until your hands are level with your chest.',
      'Squeeze your chest to bring the dumbbells back together.',
    ],
    es: {
      name: 'Aperturas inclinadas con mancuernas',
      steps: [
        'Pon el banco a unos 30 grados y sujeta mancuernas ligeras sobre la parte alta del pecho.',
        'Abre los brazos con los codos algo flexionados hasta que las manos queden a la altura del pecho.',
        'Aprieta el pecho para volver a juntar las mancuernas.',
      ],
    },
  },
  {
    slug: 'dumbbell-pullover', name: 'Dumbbell Pullover', muscle: 'lats', also: ['chest', 'triceps'],
    steps: [
      'Lie on a bench and hold one dumbbell with both hands over your chest.',
      'Lower it in an arc behind your head with your elbows slightly bent.',
      'Stop when your upper arms are in line with your body, then pull it back over your chest.',
    ],
    es: {
      name: 'Pullover con mancuerna',
      steps: [
        'Túmbate en un banco y sujeta una mancuerna con las dos manos sobre el pecho.',
        'Bájala en arco por detrás de la cabeza con los codos algo flexionados.',
        'Para cuando los brazos queden alineados con el cuerpo y vuelve a llevarla sobre el pecho.',
      ],
    },
  },
  {
    slug: 'dumbbell-shoulder-press', name: 'Dumbbell Shoulder Press', muscle: 'shoulders', also: ['triceps'],
    steps: [
      'Sit with your back supported and hold the dumbbells at ear height, elbows slightly in front of you.',
      'Press them overhead until your arms are straight.',
      'Lower them back to ear height without arching your lower back.',
    ],
    es: {
      name: 'Press de hombros con mancuernas',
      steps: [
        'Siéntate con la espalda apoyada y las mancuernas a la altura de las orejas, con los codos algo por delante.',
        'Empújalas por encima de la cabeza hasta estirar los brazos.',
        'Vuelve a la altura de las orejas sin arquear la zona lumbar.',
      ],
    },
  },
  {
    slug: 'standing-dumbbell-press', name: 'Standing Dumbbell Press', muscle: 'shoulders', also: ['triceps', 'abdominals'],
    steps: [
      'Stand with the dumbbells at your shoulders and squeeze your glutes and stomach.',
      'Press both dumbbells overhead without leaning back.',
      'Lower them slowly to your shoulders.',
    ],
    es: {
      name: 'Press de pie con mancuernas',
      steps: [
        'De pie, con las mancuernas en los hombros, aprieta glúteos y abdomen.',
        'Empuja las dos mancuernas por encima de la cabeza sin echarte atrás.',
        'Bájalas despacio a los hombros.',
      ],
    },
  },
  {
    slug: 'arnold-press', name: 'Arnold Press', muscle: 'shoulders', also: ['triceps'],
    steps: [
      'Hold the dumbbells in front of your shoulders with your palms facing you.',
      'Open your elbows to the sides as you press, turning your palms forward.',
      'Reverse the turn on the way down. Start lighter than on a normal shoulder press.',
    ],
    es: {
      name: 'Press Arnold',
      steps: [
        'Sujeta las mancuernas delante de los hombros con las palmas hacia ti.',
        'Abre los codos hacia los lados al empujar y gira las palmas hacia delante.',
        'Deshaz el giro al bajar. Empieza con menos peso que en el press de hombros normal.',
      ],
    },
  },
  {
    slug: 'lateral-raise', name: 'Dumbbell Lateral Raise', muscle: 'shoulders', also: ['traps'],
    steps: [
      'Stand with light dumbbells at your sides and your elbows slightly bent.',
      'Raise your arms out to the sides until your hands reach shoulder height.',
      'Lower them slowly. If you have to swing, use less weight.',
    ],
    es: {
      name: 'Elevaciones laterales con mancuernas',
      steps: [
        'De pie, con mancuernas ligeras a los lados y los codos algo flexionados.',
        'Sube los brazos hacia los lados hasta que las manos lleguen a la altura de los hombros.',
        'Bájalos despacio. Si necesitas balancearte, usa menos peso.',
      ],
    },
  },
  {
    slug: 'dumbbell-front-raise', name: 'Dumbbell Front Raise', muscle: 'shoulders', also: ['chest'],
    steps: [
      'Stand with the dumbbells in front of your thighs.',
      'Raise one or both arms forward to shoulder height with nearly straight elbows.',
      'Lower them slowly without leaning back.',
    ],
    es: {
      name: 'Elevaciones frontales con mancuernas',
      steps: [
        'De pie, con las mancuernas delante de los muslos.',
        'Sube uno o los dos brazos al frente hasta la altura de los hombros, con los codos casi rectos.',
        'Bájalos despacio sin echarte atrás.',
      ],
    },
  },
  {
    slug: 'dumbbell-rear-delt-fly', name: 'Dumbbell Rear Delt Fly', muscle: 'shoulders', also: ['middle-back', 'traps'],
    steps: [
      'Lean forward from the hips with a flat back and let light dumbbells hang under your shoulders.',
      'Raise your arms out to the sides with soft elbows, leading with your little fingers.',
      'Pause at shoulder height and lower slowly.',
    ],
    es: {
      name: 'Pájaros con mancuernas',
      steps: [
        'Inclínate desde la cadera con la espalda recta y deja colgar mancuernas ligeras bajo los hombros.',
        'Sube los brazos hacia los lados con los codos algo flexionados, guiando con los meñiques.',
        'Haz una pausa a la altura de los hombros y baja despacio.',
      ],
    },
  },
  {
    slug: 'dumbbell-upright-row', name: 'Dumbbell Upright Row', muscle: 'shoulders', also: ['traps', 'biceps'],
    steps: [
      'Stand with the dumbbells in front of your thighs, shoulder width apart.',
      'Pull your elbows up and out until the dumbbells reach your lower chest.',
      'Keep your elbows below your shoulders and lower under control.',
    ],
    es: {
      name: 'Remo al mentón con mancuernas',
      steps: [
        'De pie, con las mancuernas delante de los muslos a la anchura de los hombros.',
        'Sube los codos hacia arriba y afuera hasta que las mancuernas lleguen a la parte baja del pecho.',
        'Mantén los codos por debajo de los hombros y baja con control.',
      ],
    },
  },
  {
    slug: 'dumbbell-shrug', name: 'Dumbbell Shrug', muscle: 'traps', also: ['forearms'],
    steps: [
      'Stand with a heavy dumbbell in each hand and your arms straight.',
      'Lift your shoulders straight up and hold for a second.',
      'Let them down slowly until you feel a stretch.',
    ],
    es: {
      name: 'Encogimientos con mancuernas',
      steps: [
        'De pie, con una mancuerna pesada en cada mano y los brazos rectos.',
        'Sube los hombros en vertical y aguanta un segundo.',
        'Bájalos despacio hasta notar el estiramiento.',
      ],
    },
  },
  {
    slug: 'one-arm-dumbbell-row', name: 'One-Arm Dumbbell Row', muscle: 'lats', also: ['middle-back', 'biceps'],
    steps: [
      'Put one hand and the same knee on a bench, with your back flat and the dumbbell hanging.',
      'Pull the dumbbell towards your hip, keeping your elbow close to your side.',
      'Lower it until your arm is straight, without turning your torso. Do both sides.',
    ],
    es: {
      name: 'Remo con mancuerna a una mano',
      steps: [
        'Apoya una mano y la rodilla del mismo lado en un banco, con la espalda recta y la mancuerna colgando.',
        'Lleva la mancuerna hacia la cadera con el codo cerca del cuerpo.',
        'Bájala hasta estirar el brazo sin girar el torso. Trabaja los dos lados.',
      ],
    },
  },
  {
    slug: 'bent-over-dumbbell-row', name: 'Bent-Over Dumbbell Row', muscle: 'middle-back', also: ['lats', 'biceps', 'lower-back'],
    steps: [
      'Hinge forward with a flat back and let both dumbbells hang under your shoulders.',
      'Row them to the sides of your waist and squeeze your shoulder blades together.',
      'Lower them slowly and keep your torso still.',
    ],
    es: {
      name: 'Remo inclinado con mancuernas',
      steps: [
        'Inclínate desde la cadera con la espalda recta y deja colgar las dos mancuernas bajo los hombros.',
        'Llévalas a los lados de la cintura y junta las escápulas.',
        'Bájalas despacio sin mover el torso.',
      ],
    },
  },
  {
    slug: 'chest-supported-dumbbell-row', name: 'Chest-Supported Dumbbell Row', muscle: 'middle-back', also: ['lats', 'biceps', 'shoulders'],
    steps: [
      'Lie face down on a bench set to about 30 to 45 degrees with a dumbbell in each hand.',
      'Row your elbows back while your chest stays on the pad.',
      'Lower until your arms are straight and your shoulder blades spread apart.',
    ],
    es: {
      name: 'Remo con mancuernas en banco inclinado',
      steps: [
        'Túmbate boca abajo en un banco a unos 30 o 45 grados con una mancuerna en cada mano.',
        'Lleva los codos atrás sin despegar el pecho del banco.',
        'Baja hasta estirar los brazos y dejar que se separen las escápulas.',
      ],
    },
  },
  {
    slug: 'renegade-row', name: 'Renegade Row', muscle: 'middle-back', also: ['abdominals', 'lats', 'chest'],
    steps: [
      'Get into a push-up position with your hands on two flat-sided dumbbells and your feet wide.',
      'Row one dumbbell to your waist without letting your hips turn.',
      'Put it down gently and row the other side.',
    ],
    es: {
      name: 'Remo renegado',
      steps: [
        'Ponte en posición de flexión con las manos sobre dos mancuernas de caras planas y los pies separados.',
        'Lleva una mancuerna a la cintura sin que gire la cadera.',
        'Apóyala con suavidad y repite con el otro lado.',
      ],
    },
  },
  {
    slug: 'dumbbell-curl', name: 'Dumbbell Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Stand with the dumbbells at your sides and your elbows close to your body.',
      'Curl them up, turning your palms towards your shoulders.',
      'Lower them slowly until your arms are straight.',
    ],
    es: {
      name: 'Curl de bíceps con mancuernas',
      steps: [
        'De pie, con las mancuernas a los lados y los codos cerca del cuerpo.',
        'Súbelas girando las palmas hacia los hombros.',
        'Bájalas despacio hasta estirar los brazos.',
      ],
    },
  },
  {
    slug: 'hammer-curl', name: 'Dumbbell Hammer Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Hold the dumbbells at your sides with your palms facing each other.',
      'Curl them up without turning your wrists.',
      'Lower them slowly and keep your elbows still.',
    ],
    es: {
      name: 'Curl martillo con mancuernas',
      steps: [
        'Sujeta las mancuernas a los lados con las palmas enfrentadas.',
        'Súbelas sin girar las muñecas.',
        'Bájalas despacio sin mover los codos.',
      ],
    },
  },
  {
    slug: 'cross-body-hammer-curl', name: 'Cross-Body Hammer Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Stand with the dumbbells at your sides, palms facing in.',
      'Curl one dumbbell across your body towards the opposite shoulder.',
      'Lower it slowly and change arms.',
    ],
    es: {
      name: 'Curl martillo cruzado',
      steps: [
        'De pie, con las mancuernas a los lados y las palmas hacia dentro.',
        'Sube una mancuerna cruzando el cuerpo hacia el hombro contrario.',
        'Bájala despacio y cambia de brazo.',
      ],
    },
  },
  {
    slug: 'dumbbell-preacher-curl', name: 'Dumbbell Preacher Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Rest one upper arm on the preacher pad with a dumbbell in that hand.',
      'Curl up without lifting your elbow.',
      'Lower slowly to just short of straight, then do the other arm.',
    ],
    es: {
      name: 'Curl predicador con mancuerna',
      steps: [
        'Apoya un brazo en el banco predicador con una mancuerna en esa mano.',
        'Sube sin despegar el codo.',
        'Baja despacio hasta casi estirar el brazo y haz el otro lado.',
      ],
    },
  },
  {
    slug: 'concentration-curl', name: 'Concentration Curl', muscle: 'biceps',
    steps: [
      'Sit with your legs apart and brace the back of your upper arm against your inner thigh.',
      'Curl the dumbbell towards your shoulder without moving your upper arm.',
      'Squeeze for a second, then lower slowly.',
    ],
    es: {
      name: 'Curl concentrado',
      steps: [
        'Siéntate con las piernas abiertas y apoya el brazo en la cara interna del muslo.',
        'Sube la mancuerna hacia el hombro sin mover el brazo.',
        'Aprieta un segundo y baja despacio.',
      ],
    },
  },
  {
    slug: 'incline-dumbbell-curl', name: 'Incline Dumbbell Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Sit back on a bench set to about 60 degrees and let your arms hang straight down.',
      'Curl the dumbbells while your elbows stay behind your body.',
      'Lower all the way to a full stretch.',
    ],
    es: {
      name: 'Curl inclinado con mancuernas',
      steps: [
        'Recuéstate en un banco a unos 60 grados y deja colgar los brazos.',
        'Sube las mancuernas con los codos por detrás del cuerpo.',
        'Baja del todo hasta el estiramiento completo.',
      ],
    },
  },
  {
    slug: 'spider-curl', name: 'Spider Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Lie with your chest on an incline bench and let your arms hang straight down in front of it.',
      'Curl the dumbbells without letting your upper arms swing.',
      'Squeeze at the top and lower slowly.',
    ],
    es: {
      name: 'Curl araña',
      steps: [
        'Apoya el pecho en un banco inclinado y deja colgar los brazos por delante.',
        'Sube las mancuernas sin balancear los brazos.',
        'Aprieta arriba y baja despacio.',
      ],
    },
  },
  {
    slug: 'zottman-curl', name: 'Zottman Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Curl the dumbbells up with your palms facing up.',
      'At the top, turn your palms to face down.',
      'Lower slowly in that position, then turn your palms back for the next rep.',
    ],
    es: {
      name: 'Curl Zottman',
      steps: [
        'Sube las mancuernas con las palmas hacia arriba.',
        'Arriba, gira las palmas hacia abajo.',
        'Baja despacio en esa posición y vuelve a girar para la siguiente repetición.',
      ],
    },
  },
  {
    slug: 'dumbbell-overhead-triceps-extension', name: 'Dumbbell Overhead Triceps Extension', muscle: 'triceps', also: ['shoulders'],
    steps: [
      'Hold one dumbbell overhead with both hands around its upper end.',
      'Lower it behind your head by bending your elbows, keeping them pointed up.',
      'Straighten your arms again without arching your back.',
    ],
    es: {
      name: 'Extensión de tríceps sobre la cabeza con mancuerna',
      steps: [
        'Sujeta una mancuerna por encima de la cabeza con las dos manos en su extremo superior.',
        'Bájala por detrás de la cabeza flexionando los codos, que apuntan hacia arriba.',
        'Vuelve a estirar los brazos sin arquear la espalda.',
      ],
    },
  },
  {
    slug: 'dumbbell-skullcrusher', name: 'Dumbbell Skullcrusher', muscle: 'triceps',
    steps: [
      'Lie on a bench with the dumbbells over your shoulders and your palms facing each other.',
      'Bend your elbows and lower the dumbbells to the sides of your head.',
      'Straighten your arms while your elbows stay pointed at the ceiling.',
    ],
    es: {
      name: 'Press francés con mancuernas',
      steps: [
        'Túmbate en un banco con las mancuernas sobre los hombros y las palmas enfrentadas.',
        'Flexiona los codos y baja las mancuernas a los lados de la cabeza.',
        'Estira los brazos con los codos apuntando al techo.',
      ],
    },
  },
  {
    slug: 'dumbbell-triceps-kickback', name: 'Dumbbell Triceps Kickback', muscle: 'triceps',
    steps: [
      'Lean forward with a flat back and lift your upper arm until it is level with your torso.',
      'Straighten your elbow until the dumbbell is behind you.',
      'Squeeze, then bend the elbow again without dropping your upper arm.',
    ],
    es: {
      name: 'Patada de tríceps con mancuerna',
      steps: [
        'Inclínate con la espalda recta y sube el brazo hasta alinearlo con el torso.',
        'Estira el codo hasta llevar la mancuerna hacia atrás.',
        'Aprieta y vuelve a flexionar sin bajar el brazo.',
      ],
    },
  },
  {
    slug: 'dumbbell-wrist-curl', name: 'Dumbbell Wrist Curl', muscle: 'forearms',
    steps: [
      'Sit and rest your forearms on your thighs with your palms up and your hands past your knees.',
      'Lower the dumbbells by bending your wrists back.',
      'Curl your wrists up and hold for a second.',
    ],
    es: {
      name: 'Curl de muñeca con mancuernas',
      steps: [
        'Siéntate y apoya los antebrazos en los muslos, con las palmas arriba y las manos por delante de las rodillas.',
        'Baja las mancuernas doblando las muñecas hacia atrás.',
        'Flexiona las muñecas hacia arriba y aguanta un segundo.',
      ],
    },
  },
  {
    slug: 'goblet-squat', name: 'Goblet Squat', muscle: 'quadriceps', also: ['glutes', 'abdominals'],
    steps: [
      'Hold a dumbbell or kettlebell against your chest with your elbows pointing down.',
      'Squat between your legs with your chest up and your heels on the floor.',
      'Let your elbows pass inside your knees, then stand up.',
    ],
    es: {
      name: 'Sentadilla goblet',
      steps: [
        'Sujeta una mancuerna o kettlebell contra el pecho con los codos hacia abajo.',
        'Baja entre las piernas con el pecho alto y los talones en el suelo.',
        'Deja que los codos pasen por dentro de las rodillas y sube.',
      ],
    },
  },
  {
    slug: 'dumbbell-squat', name: 'Dumbbell Squat', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Stand with a dumbbell in each hand at your sides and your feet shoulder width apart.',
      'Squat down with your chest up and your knees in line with your toes.',
      'Push through your whole foot to stand up.',
    ],
    es: {
      name: 'Sentadilla con mancuernas',
      steps: [
        'De pie, con una mancuerna en cada mano a los lados y los pies a la anchura de los hombros.',
        'Baja con el pecho alto y las rodillas alineadas con los pies.',
        'Empuja con todo el pie para subir.',
      ],
    },
  },
  {
    slug: 'dumbbell-lunge', name: 'Dumbbell Lunge', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Stand tall with a dumbbell in each hand.',
      'Step forward and lower until both knees are bent at about 90 degrees.',
      'Push back to where you started and change legs.',
    ],
    es: {
      name: 'Zancada con mancuernas',
      steps: [
        'Ponte erguido con una mancuerna en cada mano.',
        'Da un paso adelante y baja hasta flexionar las dos rodillas a unos 90 grados.',
        'Empuja para volver al inicio y cambia de pierna.',
      ],
    },
  },
  {
    slug: 'walking-lunge', name: 'Dumbbell Walking Lunge', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Hold the dumbbells at your sides with your torso upright and a clear path ahead.',
      'Take a long step and lower your back knee close to the floor.',
      'Drive through the front heel and step straight into the next lunge. Count reps per leg.',
    ],
    es: {
      name: 'Zancada caminando con mancuernas',
      steps: [
        'Sujeta las mancuernas a los lados, con el torso erguido y el camino libre.',
        'Da un paso largo y acerca la rodilla de atrás al suelo.',
        'Empuja con el talón de delante y pasa directamente a la siguiente zancada. Cuenta repeticiones por pierna.',
      ],
    },
  },
  {
    slug: 'dumbbell-reverse-lunge', name: 'Dumbbell Reverse Lunge', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Stand with the dumbbells at your sides.',
      'Step back and lower your back knee towards the floor with most of your weight on the front foot.',
      'Push through the front foot to stand up again.',
    ],
    es: {
      name: 'Zancada inversa con mancuernas',
      steps: [
        'De pie, con las mancuernas a los lados.',
        'Da un paso atrás y baja la rodilla hacia el suelo, con casi todo el peso en el pie de delante.',
        'Empuja con el pie de delante para volver a ponerte de pie.',
      ],
    },
  },
  {
    slug: 'dumbbell-split-squat', name: 'Dumbbell Split Squat', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Stand with one foot well in front of the other and a dumbbell in each hand.',
      'Lower straight down until your back knee almost touches the floor.',
      'Push up through the front foot without moving your feet. Finish one side first.',
    ],
    es: {
      name: 'Sentadilla dividida con mancuernas',
      steps: [
        'Ponte con un pie bien adelantado y una mancuerna en cada mano.',
        'Baja en vertical hasta que la rodilla de atrás casi toque el suelo.',
        'Sube empujando con el pie de delante sin mover los pies. Termina un lado antes de cambiar.',
      ],
    },
  },
  {
    slug: 'bulgarian-split-squat', name: 'Bulgarian Split Squat', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Stand a long step in front of a bench and rest the top of your back foot on it.',
      'Lower until your front thigh is about parallel with the floor.',
      'Push up through the front foot and keep your hips level.',
      'Learn the balance without weight before you add dumbbells.',
    ],
    es: {
      name: 'Sentadilla búlgara',
      steps: [
        'Colócate a un paso largo de un banco y apoya en él el empeine del pie de atrás.',
        'Baja hasta que el muslo de delante quede más o menos paralelo al suelo.',
        'Sube empujando con el pie de delante y mantén la cadera nivelada.',
        'Domina el equilibrio sin peso antes de usar mancuernas.',
      ],
    },
  },
  {
    slug: 'dumbbell-step-up', name: 'Dumbbell Step-Up', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Stand in front of a stable box with a dumbbell in each hand.',
      'Put your whole foot on the box and stand up without pushing off the back foot.',
      'Lower yourself slowly and repeat on the same leg.',
    ],
    es: {
      name: 'Subida al cajón con mancuernas',
      steps: [
        'Ponte frente a un cajón estable con una mancuerna en cada mano.',
        'Apoya el pie entero en el cajón y sube sin impulsarte con el pie de atrás.',
        'Baja despacio y repite con la misma pierna.',
      ],
    },
  },
  {
    slug: 'dumbbell-romanian-deadlift', name: 'Dumbbell Romanian Deadlift', muscle: 'hamstrings', also: ['glutes', 'lower-back'],
    steps: [
      'Stand with the dumbbells in front of your thighs and your knees slightly bent.',
      'Push your hips back and lower the dumbbells close to your legs.',
      'Stop when your hamstrings are stretched, then bring your hips forward to stand.',
    ],
    es: {
      name: 'Peso muerto rumano con mancuernas',
      steps: [
        'De pie, con las mancuernas delante de los muslos y las rodillas algo flexionadas.',
        'Lleva la cadera atrás y baja las mancuernas cerca de las piernas.',
        'Para cuando se estiren los isquios y lleva la cadera adelante para subir.',
      ],
    },
  },
  {
    slug: 'single-leg-romanian-deadlift', name: 'Single-Leg Romanian Deadlift', muscle: 'hamstrings', also: ['glutes', 'lower-back'],
    steps: [
      'Stand on one leg with the knee slightly bent and a dumbbell in the opposite hand.',
      'Hinge forward while your free leg goes back in line with your torso.',
      'Keep your hips square to the floor and stand up again. Hold on to something if you wobble.',
    ],
    es: {
      name: 'Peso muerto rumano a una pierna',
      steps: [
        'Apóyate en una pierna con la rodilla algo flexionada y una mancuerna en la mano contraria.',
        'Inclínate mientras la pierna libre va hacia atrás, alineada con el torso.',
        'Mantén la cadera paralela al suelo y vuelve a subir. Agárrate a algo si pierdes el equilibrio.',
      ],
    },
  },
  {
    slug: 'dumbbell-hip-thrust', name: 'Dumbbell Hip Thrust', muscle: 'glutes', also: ['hamstrings'],
    steps: [
      'Rest your upper back on a bench and hold a dumbbell on your hips.',
      'Push through your heels until your body is level from shoulders to knees.',
      'Squeeze your glutes for a second and lower slowly.',
    ],
    es: {
      name: 'Hip thrust con mancuerna',
      steps: [
        'Apoya la parte alta de la espalda en un banco y sujeta una mancuerna sobre la cadera.',
        'Empuja con los talones hasta alinear el cuerpo de hombros a rodillas.',
        'Aprieta los glúteos un segundo y baja despacio.',
      ],
    },
  },
  {
    slug: 'dumbbell-calf-raise', name: 'Dumbbell Calf Raise', muscle: 'calves',
    steps: [
      'Stand with the balls of your feet on a step and a dumbbell in one or both hands.',
      'Lower your heels below the step.',
      'Rise onto your toes, hold for a second and lower slowly.',
    ],
    es: {
      name: 'Elevación de talones con mancuernas',
      steps: [
        'Apoya la parte delantera de los pies en un escalón con una mancuerna en una o ambas manos.',
        'Baja los talones por debajo del escalón.',
        'Sube de puntillas, aguanta un segundo y baja despacio.',
      ],
    },
  },
  {
    slug: 'dumbbell-thruster', name: 'Dumbbell Thruster', muscle: 'quadriceps', also: ['shoulders', 'glutes', 'triceps'],
    steps: [
      'Hold the dumbbells at your shoulders and squat down.',
      'Stand up fast and press the dumbbells overhead in the same movement.',
      'Bring them back to your shoulders as you go into the next squat.',
    ],
    es: {
      name: 'Thruster con mancuernas',
      steps: [
        'Sujeta las mancuernas en los hombros y baja en sentadilla.',
        'Sube rápido y empuja las mancuernas por encima de la cabeza en el mismo movimiento.',
        'Devuélvelas a los hombros al bajar a la siguiente sentadilla.',
      ],
    },
  },
  {
    slug: 'dumbbell-snatch', name: 'Dumbbell Snatch', muscle: 'shoulders', also: ['glutes', 'hamstrings', 'traps', 'quadriceps'], category: 'olympic-weightlifting',
    steps: [
      'Stand over a dumbbell and grip it with one hand, with a flat back and bent knees.',
      'Stand up hard and pull the dumbbell up close to your body.',
      'Punch your hand up to catch it overhead with a straight arm.',
      'Lower it to your shoulder first, then to the floor.',
    ],
    es: {
      name: 'Arrancada con mancuerna',
      steps: [
        'Colócate sobre una mancuerna y agárrala con una mano, con la espalda recta y las rodillas flexionadas.',
        'Levántate con fuerza y sube la mancuerna pegada al cuerpo.',
        'Lanza la mano hacia arriba para recibirla con el brazo estirado.',
        'Bájala primero al hombro y después al suelo.',
      ],
    },
  },
  {
    slug: 'farmers-walk', name: 'Farmer’s Walk', muscle: 'forearms', also: ['traps', 'abdominals', 'glutes'], category: 'strongman', tracking: 'time_weight',
    steps: [
      'Pick up two heavy dumbbells or handles with a flat back, as in a deadlift.',
      'Walk with short, steady steps, your shoulders back and your stomach tight.',
      'Put the weights down with bent knees before your grip gives out.',
    ],
    es: {
      name: 'Paseo del granjero',
      steps: [
        'Levanta dos mancuernas o asas pesadas con la espalda recta, como en un peso muerto.',
        'Camina con pasos cortos y firmes, los hombros atrás y el abdomen apretado.',
        'Deja el peso flexionando las rodillas antes de que te falle el agarre.',
      ],
    },
  },
  {
    slug: 'suitcase-carry', name: 'Suitcase Carry', muscle: 'abdominals', also: ['forearms', 'traps'], category: 'strongman', tracking: 'time_weight',
    steps: [
      'Hold one heavy dumbbell or kettlebell at your side.',
      'Walk slowly without leaning towards or away from the weight.',
      'Turn round, change hands and walk back.',
    ],
    es: {
      name: 'Paseo de la maleta',
      steps: [
        'Sujeta una mancuerna o kettlebell pesada a un lado.',
        'Camina despacio sin inclinarte hacia el peso ni hacia el lado contrario.',
        'Da la vuelta, cambia de mano y regresa.',
      ],
    },
  },
])
