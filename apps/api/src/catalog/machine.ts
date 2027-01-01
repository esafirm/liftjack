import { withEquipment } from './entry.ts'

export const machine = withEquipment('machine', [
  {
    slug: 'leg-press', name: 'Leg Press', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Sit with your back and hips flat on the pads and your feet shoulder width apart on the plate.',
      'Release the safety and lower the weight until your knees are bent at about 90 degrees.',
      'Stop before your lower back lifts off the seat.',
      'Press through your whole foot and don’t slam your knees straight.',
    ],
    es: {
      name: 'Prensa de piernas',
      steps: [
        'Siéntate con la espalda y la cadera bien apoyadas y los pies a la anchura de los hombros en la plataforma.',
        'Suelta el seguro y baja el peso hasta flexionar las rodillas a unos 90 grados.',
        'Para antes de que la zona lumbar se despegue del asiento.',
        'Empuja con todo el pie y no bloquees las rodillas de golpe.',
      ],
    },
  },
  {
    slug: 'single-leg-press', name: 'Single-Leg Press', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Set less than half of your usual leg press weight.',
      'Place one foot in the middle of the plate and keep the other on the floor.',
      'Lower slowly with your knee in line with your toes, then press up. Do both sides.',
    ],
    es: {
      name: 'Prensa a una pierna',
      steps: [
        'Pon menos de la mitad de tu peso habitual en prensa.',
        'Coloca un pie en el centro de la plataforma y deja el otro en el suelo.',
        'Baja despacio con la rodilla alineada con el pie y empuja. Trabaja los dos lados.',
      ],
    },
  },
  {
    slug: 'hack-squat', name: 'Hack Squat Machine', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Stand on the platform with your back flat on the pad and your shoulders under the supports.',
      'Release the safety and lower yourself until your thighs are at least parallel with the plate.',
      'Push up through your whole foot without locking your knees hard.',
    ],
    es: {
      name: 'Sentadilla hack en máquina',
      steps: [
        'Súbete a la plataforma con la espalda pegada al respaldo y los hombros bajo los apoyos.',
        'Suelta el seguro y baja hasta que los muslos queden al menos paralelos a la plataforma.',
        'Empuja con todo el pie sin bloquear las rodillas con fuerza.',
      ],
    },
  },
  {
    slug: 'pendulum-squat', name: 'Pendulum Squat', muscle: 'quadriceps', also: ['glutes'],
    steps: [
      'Set your shoulders under the pads and your feet in the middle of the platform.',
      'Lower slowly as deep as you can with your back against the pad.',
      'Push up smoothly and stop just short of locking your knees.',
    ],
    es: {
      name: 'Sentadilla péndulo',
      steps: [
        'Coloca los hombros bajo las almohadillas y los pies en el centro de la plataforma.',
        'Baja despacio todo lo que puedas con la espalda apoyada.',
        'Empuja de forma continua y para justo antes de bloquear las rodillas.',
      ],
    },
  },
  {
    slug: 'belt-squat', name: 'Belt Squat', muscle: 'quadriceps', also: ['glutes', 'adductors'],
    steps: [
      'Put the belt around your hips and clip it to the weight.',
      'Stand tall, release the support and hold the handles lightly.',
      'Squat down with your torso upright, then stand up. Your back carries no load here.',
    ],
    es: {
      name: 'Sentadilla con cinturón',
      steps: [
        'Ponte el cinturón en la cadera y engánchalo al peso.',
        'Ponte erguido, suelta el soporte y agarra las asas sin tirar de ellas.',
        'Baja con el torso vertical y vuelve a subir. Aquí la espalda no soporta carga.',
      ],
    },
  },
  {
    slug: 'leg-extension', name: 'Leg Extension', muscle: 'quadriceps',
    steps: [
      'Adjust the seat so your knees line up with the pivot and the pad rests just above your feet.',
      'Straighten your legs and squeeze your thighs for a second.',
      'Lower the weight slowly without letting the plates touch.',
    ],
    es: {
      name: 'Extensión de cuádriceps',
      steps: [
        'Ajusta el asiento para que las rodillas coincidan con el eje y el rodillo quede justo encima de los pies.',
        'Estira las piernas y aprieta los muslos un segundo.',
        'Baja despacio sin que las placas lleguen a tocarse.',
      ],
    },
  },
  {
    slug: 'leg-curl', name: 'Lying Leg Curl', muscle: 'hamstrings', also: ['calves'],
    steps: [
      'Lie face down with your knees just past the edge of the bench and the pad above your heels.',
      'Curl your heels towards your glutes without lifting your hips.',
      'Lower slowly until your legs are almost straight.',
    ],
    es: {
      name: 'Curl femoral tumbado',
      steps: [
        'Túmbate boca abajo con las rodillas justo fuera del banco y el rodillo sobre los talones.',
        'Lleva los talones hacia los glúteos sin levantar la cadera.',
        'Baja despacio hasta casi estirar las piernas.',
      ],
    },
  },
  {
    slug: 'seated-leg-curl', name: 'Seated Leg Curl', muscle: 'hamstrings', also: ['calves'],
    steps: [
      'Line your knees up with the pivot and press the thigh pad down so your legs stay put.',
      'Pull your heels down and back as far as you can.',
      'Let the weight return slowly until your legs are nearly straight.',
    ],
    es: {
      name: 'Curl femoral sentado',
      steps: [
        'Alinea las rodillas con el eje y ajusta la almohadilla de los muslos para que no se muevan las piernas.',
        'Lleva los talones abajo y atrás todo lo que puedas.',
        'Deja volver el peso despacio hasta casi estirar las piernas.',
      ],
    },
  },
  {
    slug: 'standing-leg-curl', name: 'Standing Leg Curl', muscle: 'hamstrings',
    steps: [
      'Stand at the machine with one ankle behind the pad and hold the handles.',
      'Curl your heel up towards your glutes while your thigh stays vertical.',
      'Lower slowly, finish the set and change legs.',
    ],
    es: {
      name: 'Curl femoral de pie',
      steps: [
        'Ponte en la máquina con un tobillo detrás del rodillo y agarra las asas.',
        'Sube el talón hacia el glúteo con el muslo vertical.',
        'Baja despacio, termina la serie y cambia de pierna.',
      ],
    },
  },
  {
    slug: 'calf-press', name: 'Leg Press Calf Raise', muscle: 'calves',
    steps: [
      'Sit in the leg press with the balls of your feet on the lower edge of the plate and your knees almost straight.',
      'Keep the safety on if the machine allows it, and let your toes come back towards you.',
      'Push the plate away with your toes and pause.',
    ],
    es: {
      name: 'Elevación de talones en prensa',
      steps: [
        'Siéntate en la prensa con la parte delantera de los pies en el borde inferior y las rodillas casi rectas.',
        'Deja puesto el seguro si la máquina lo permite y deja que las puntas vengan hacia ti.',
        'Empuja la plataforma con las puntas de los pies y haz una pausa.',
      ],
    },
  },
  {
    slug: 'standing-calf-raise', name: 'Standing Calf Raise', muscle: 'calves',
    steps: [
      'Stand with your shoulders under the pads and the balls of your feet on the step.',
      'Lower your heels until you feel a stretch in your calves.',
      'Rise as high as you can, hold for a second and lower slowly.',
    ],
    es: {
      name: 'Elevación de talones de pie en máquina',
      steps: [
        'Coloca los hombros bajo las almohadillas y la parte delantera de los pies en el escalón.',
        'Baja los talones hasta notar el estiramiento en los gemelos.',
        'Sube todo lo que puedas, aguanta un segundo y baja despacio.',
      ],
    },
  },
  {
    slug: 'seated-calf-raise', name: 'Seated Calf Raise', muscle: 'calves',
    steps: [
      'Sit with the pads on your lower thighs and the balls of your feet on the step.',
      'Release the safety and let your heels sink slowly.',
      'Push up onto your toes and pause at the top.',
    ],
    es: {
      name: 'Elevación de talones sentado',
      steps: [
        'Siéntate con las almohadillas en la parte baja de los muslos y la parte delantera de los pies en el escalón.',
        'Suelta el seguro y deja bajar los talones despacio.',
        'Sube de puntillas y haz una pausa arriba.',
      ],
    },
  },
  {
    slug: 'hip-adduction', name: 'Hip Adduction Machine', muscle: 'adductors',
    steps: [
      'Sit with the pads against the inside of your knees and open your legs to a comfortable stretch.',
      'Squeeze your legs together without leaning forward.',
      'Return slowly to the stretch.',
    ],
    es: {
      name: 'Aductores en máquina',
      steps: [
        'Siéntate con las almohadillas en la cara interna de las rodillas y abre las piernas hasta un estiramiento cómodo.',
        'Cierra las piernas sin inclinarte hacia delante.',
        'Vuelve despacio a la posición abierta.',
      ],
    },
  },
  {
    slug: 'hip-abduction', name: 'Hip Abduction Machine', muscle: 'abductors', also: ['glutes'],
    steps: [
      'Sit with the pads against the outside of your knees and your back supported.',
      'Push your knees apart as far as you can control.',
      'Hold for a moment, then let them close slowly.',
    ],
    es: {
      name: 'Abductores en máquina',
      steps: [
        'Siéntate con las almohadillas en la cara externa de las rodillas y la espalda apoyada.',
        'Separa las rodillas todo lo que puedas con control.',
        'Aguanta un momento y deja que se cierren despacio.',
      ],
    },
  },
  {
    slug: 'machine-hip-thrust', name: 'Hip Thrust Machine', muscle: 'glutes', also: ['hamstrings'],
    steps: [
      'Sit with your upper back on the pad and fasten the belt or roller over your hips.',
      'Push through your heels until your hips are fully open.',
      'Squeeze your glutes and lower slowly without arching your back.',
    ],
    es: {
      name: 'Hip thrust en máquina',
      steps: [
        'Siéntate con la parte alta de la espalda en el respaldo y ajusta el cinturón o rodillo sobre la cadera.',
        'Empuja con los talones hasta extender la cadera del todo.',
        'Aprieta los glúteos y baja despacio sin arquear la espalda.',
      ],
    },
  },
  {
    slug: 'machine-glute-kickback', name: 'Glute Kickback Machine', muscle: 'glutes', also: ['hamstrings'],
    steps: [
      'Lean on the chest pad and place one foot on the plate.',
      'Push your foot back until your hip is straight, without arching your lower back.',
      'Return slowly and finish all reps before you change legs.',
    ],
    es: {
      name: 'Patada de glúteo en máquina',
      steps: [
        'Apoya el pecho en la almohadilla y coloca un pie en la plataforma.',
        'Empuja el pie hacia atrás hasta extender la cadera, sin arquear la zona lumbar.',
        'Vuelve despacio y termina todas las repeticiones antes de cambiar de pierna.',
      ],
    },
  },
  {
    slug: 'machine-chest-press', name: 'Machine Chest Press', muscle: 'chest', also: ['triceps', 'shoulders'],
    steps: [
      'Set the seat so the handles are level with the middle of your chest.',
      'Keep your shoulder blades on the pad and press until your arms are almost straight.',
      'Bring the handles back slowly until you feel a stretch.',
    ],
    es: {
      name: 'Press de pecho en máquina',
      steps: [
        'Ajusta el asiento para que las asas queden a la altura de la mitad del pecho.',
        'Mantén las escápulas en el respaldo y empuja hasta casi estirar los brazos.',
        'Vuelve despacio hasta notar el estiramiento.',
      ],
    },
  },
  {
    slug: 'machine-incline-chest-press', name: 'Machine Incline Chest Press', muscle: 'chest', also: ['shoulders', 'triceps'],
    steps: [
      'Set the seat so the handles start at your upper chest.',
      'Press up and forward without shrugging your shoulders.',
      'Lower the weight slowly and stop before the plates touch.',
    ],
    es: {
      name: 'Press inclinado en máquina',
      steps: [
        'Ajusta el asiento para que las asas empiecen a la altura de la parte alta del pecho.',
        'Empuja hacia arriba y adelante sin encoger los hombros.',
        'Baja despacio y para antes de que se toquen las placas.',
      ],
    },
  },
  {
    slug: 'pec-deck', name: 'Pec Deck', muscle: 'chest', also: ['shoulders'],
    steps: [
      'Sit with your back flat and the handles at chest height.',
      'Bring the handles together in front of you with your elbows slightly bent.',
      'Open slowly until your hands are in line with your chest, not further back.',
    ],
    es: {
      name: 'Contractora de pecho',
      steps: [
        'Siéntate con la espalda apoyada y las asas a la altura del pecho.',
        'Junta las asas delante de ti con los codos algo flexionados.',
        'Abre despacio hasta que las manos queden a la altura del pecho, no más atrás.',
      ],
    },
  },
  {
    slug: 'reverse-pec-deck', name: 'Reverse Pec Deck', muscle: 'shoulders', also: ['middle-back', 'traps'],
    steps: [
      'Sit facing the pad with the handles at shoulder height.',
      'Open your arms out and back with soft elbows.',
      'Stop when your hands are level with your shoulders and return slowly.',
    ],
    es: {
      name: 'Contractora inversa',
      steps: [
        'Siéntate de cara al respaldo con las asas a la altura de los hombros.',
        'Abre los brazos hacia fuera y atrás con los codos algo flexionados.',
        'Para cuando las manos estén a la altura de los hombros y vuelve despacio.',
      ],
    },
  },
  {
    slug: 'machine-shoulder-press', name: 'Machine Shoulder Press', muscle: 'shoulders', also: ['triceps'],
    steps: [
      'Set the seat so the handles are at about shoulder height.',
      'Press overhead with your back on the pad and your stomach tight.',
      'Lower slowly until your hands are level with your ears.',
    ],
    es: {
      name: 'Press de hombros en máquina',
      steps: [
        'Ajusta el asiento para que las asas queden más o menos a la altura de los hombros.',
        'Empuja hacia arriba con la espalda apoyada y el abdomen apretado.',
        'Baja despacio hasta que las manos queden a la altura de las orejas.',
      ],
    },
  },
  {
    slug: 'machine-lateral-raise', name: 'Machine Lateral Raise', muscle: 'shoulders', also: ['traps'],
    steps: [
      'Sit with the pads against your upper arms just above the elbows.',
      'Raise your elbows out to the sides up to shoulder height.',
      'Lower slowly and keep some tension at the bottom.',
    ],
    es: {
      name: 'Elevaciones laterales en máquina',
      steps: [
        'Siéntate con las almohadillas en los brazos, justo por encima de los codos.',
        'Sube los codos hacia los lados hasta la altura de los hombros.',
        'Baja despacio y conserva algo de tensión abajo.',
      ],
    },
  },
  {
    slug: 'machine-row', name: 'Machine Row', muscle: 'middle-back', also: ['lats', 'biceps'],
    steps: [
      'Set the chest pad so you can just reach the handles with straight arms.',
      'Pull your elbows back and squeeze your shoulder blades together.',
      'Return slowly and let your shoulders move forward at the end.',
    ],
    es: {
      name: 'Remo en máquina',
      steps: [
        'Ajusta el apoyo del pecho para alcanzar las asas con los brazos estirados.',
        'Lleva los codos atrás y junta las escápulas.',
        'Vuelve despacio y deja que los hombros avancen al final.',
      ],
    },
  },
  {
    slug: 'iso-lateral-row', name: 'Iso-Lateral Row Machine', muscle: 'lats', also: ['middle-back', 'biceps'],
    steps: [
      'Sit with your chest on the pad and load both sides equally.',
      'Pull one or both handles towards your waist.',
      'Let your arms straighten slowly without leaving the pad.',
    ],
    es: {
      name: 'Remo unilateral en máquina',
      steps: [
        'Siéntate con el pecho en el apoyo y carga los dos lados por igual.',
        'Lleva una o las dos asas hacia la cintura.',
        'Deja que los brazos se estiren despacio sin separarte del apoyo.',
      ],
    },
  },
  {
    slug: 'assisted-pull-up', name: 'Assisted Pull-Up', muscle: 'lats', also: ['biceps', 'middle-back'],
    steps: [
      'Choose the help you need: more weight on the stack makes it easier.',
      'Kneel on the pad and hang from the bar with straight arms.',
      'Pull your chest towards the bar, then lower yourself slowly.',
    ],
    es: {
      name: 'Dominadas asistidas',
      steps: [
        'Elige la ayuda que necesitas: más peso en la máquina lo hace más fácil.',
        'Arrodíllate en la almohadilla y cuélgate con los brazos estirados.',
        'Lleva el pecho hacia la barra y baja despacio.',
      ],
    },
  },
  {
    slug: 'assisted-dip', name: 'Assisted Dip', muscle: 'triceps', also: ['chest', 'shoulders'],
    steps: [
      'Set the assistance, kneel on the pad and support yourself on straight arms.',
      'Lower until your elbows are bent at about 90 degrees.',
      'Push up without shrugging your shoulders.',
    ],
    es: {
      name: 'Fondos asistidos',
      steps: [
        'Ajusta la ayuda, arrodíllate en la almohadilla y sostente con los brazos estirados.',
        'Baja hasta flexionar los codos a unos 90 grados.',
        'Empuja hacia arriba sin encoger los hombros.',
      ],
    },
  },
  {
    slug: 'machine-biceps-curl', name: 'Machine Biceps Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Line your elbows up with the pivot and rest your upper arms on the pad.',
      'Curl the handles up without lifting your shoulders.',
      'Lower slowly until your arms are almost straight.',
    ],
    es: {
      name: 'Curl de bíceps en máquina',
      steps: [
        'Alinea los codos con el eje y apoya los brazos en la almohadilla.',
        'Sube las asas sin levantar los hombros.',
        'Baja despacio hasta casi estirar los brazos.',
      ],
    },
  },
  {
    slug: 'machine-preacher-curl', name: 'Machine Preacher Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Set the seat so your armpits rest on the top of the angled pad.',
      'Curl up until your forearms are nearly vertical.',
      'Lower in about three seconds without letting the weight pull you down.',
    ],
    es: {
      name: 'Curl predicador en máquina',
      steps: [
        'Ajusta el asiento para que las axilas descansen en la parte alta de la almohadilla inclinada.',
        'Sube hasta que los antebrazos queden casi verticales.',
        'Baja en unos tres segundos sin dejar que el peso te arrastre.',
      ],
    },
  },
  {
    slug: 'machine-triceps-extension', name: 'Machine Triceps Extension', muscle: 'triceps',
    steps: [
      'Rest your upper arms on the pad with your elbows in line with the pivot.',
      'Push the handles down until your arms are straight.',
      'Return slowly until you feel your triceps stretch.',
    ],
    es: {
      name: 'Extensión de tríceps en máquina',
      steps: [
        'Apoya los brazos en la almohadilla con los codos alineados con el eje.',
        'Empuja las asas hasta estirar los brazos.',
        'Vuelve despacio hasta notar que se estiran los tríceps.',
      ],
    },
  },
  {
    slug: 'machine-crunch', name: 'Machine Crunch', muscle: 'abdominals',
    steps: [
      'Sit with the pad on your upper chest or hold the handles beside your head.',
      'Curl your ribs down towards your hips, using your stomach and not your arms.',
      'Come back up slowly.',
    ],
    es: {
      name: 'Crunch en máquina',
      steps: [
        'Siéntate con la almohadilla en la parte alta del pecho o agarra las asas junto a la cabeza.',
        'Acerca las costillas a la cadera usando el abdomen y no los brazos.',
        'Vuelve despacio.',
      ],
    },
  },
  {
    slug: 'machine-back-extension', name: 'Machine Back Extension', muscle: 'lower-back', also: ['glutes'],
    steps: [
      'Sit with the roller across your upper back and your feet braced.',
      'Push back smoothly until your torso is in line with your hips.',
      'Return slowly and keep the movement free of jerks.',
    ],
    es: {
      name: 'Extensión lumbar en máquina',
      steps: [
        'Siéntate con el rodillo en la parte alta de la espalda y los pies bien apoyados.',
        'Empuja hacia atrás de forma continua hasta alinear el torso con la cadera.',
        'Vuelve despacio, sin tirones.',
      ],
    },
  },
  {
    slug: 'reverse-hyperextension', name: 'Reverse Hyperextension', muscle: 'glutes', also: ['hamstrings', 'lower-back'],
    steps: [
      'Lie face down on the pad with your hips at the edge and your legs hanging.',
      'Raise your legs until they are level with your torso by squeezing your glutes.',
      'Lower them slowly and don’t use the swing.',
    ],
    es: {
      name: 'Hiperextensión inversa',
      steps: [
        'Túmbate boca abajo con la cadera en el borde y las piernas colgando.',
        'Sube las piernas hasta la altura del torso apretando los glúteos.',
        'Bájalas despacio y no aproveches el balanceo.',
      ],
    },
  },
  {
    slug: 'smith-machine-bench-press', name: 'Smith Machine Bench Press', muscle: 'chest', also: ['triceps', 'shoulders'],
    steps: [
      'Place the bench so the bar comes down to your lower chest, and set the safety stops.',
      'Turn the bar to unhook it and lower it under control.',
      'Press up, and turn the bar back into the hooks when you finish.',
    ],
    es: {
      name: 'Press de banca en máquina Smith',
      steps: [
        'Coloca el banco para que la barra baje a la parte baja del pecho y ajusta los topes.',
        'Gira la barra para soltarla y bájala con control.',
        'Empuja hacia arriba y vuelve a engancharla al terminar.',
      ],
    },
  },
  {
    slug: 'smith-machine-incline-bench-press', name: 'Smith Machine Incline Bench Press', muscle: 'chest', also: ['shoulders', 'triceps'],
    steps: [
      'Set the bench to about 30 degrees with the bar over your upper chest.',
      'Unhook the bar and lower it until it almost touches you.',
      'Press up with your shoulder blades on the bench.',
    ],
    es: {
      name: 'Press inclinado en máquina Smith',
      steps: [
        'Pon el banco a unos 30 grados con la barra sobre la parte alta del pecho.',
        'Suelta la barra y bájala hasta casi tocarte.',
        'Empuja con las escápulas pegadas al banco.',
      ],
    },
  },
  {
    slug: 'smith-machine-squat', name: 'Smith Machine Squat', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Rest the bar on your upper back and put your feet slightly in front of it.',
      'Unhook the bar and squat until your thighs are parallel with the floor.',
      'Stand up, and hook the bar before you step out. Set the safety stops first.',
    ],
    es: {
      name: 'Sentadilla en máquina Smith',
      steps: [
        'Apoya la barra en la parte alta de la espalda y pon los pies un poco por delante.',
        'Suelta la barra y baja hasta que los muslos queden paralelos al suelo.',
        'Sube y engancha la barra antes de salir. Ajusta primero los topes.',
      ],
    },
  },
  {
    slug: 'smith-machine-shoulder-press', name: 'Smith Machine Shoulder Press', muscle: 'shoulders', also: ['triceps'],
    steps: [
      'Sit upright with the bar passing just in front of your face.',
      'Unhook it and lower it to chin height.',
      'Press overhead with your back against the pad.',
    ],
    es: {
      name: 'Press de hombros en máquina Smith',
      steps: [
        'Siéntate erguido con la barra pasando justo por delante de la cara.',
        'Suéltala y bájala a la altura de la barbilla.',
        'Empuja hacia arriba con la espalda apoyada.',
      ],
    },
  },
  {
    slug: 'smith-machine-calf-raise', name: 'Smith Machine Calf Raise', muscle: 'calves',
    steps: [
      'Put a low step under the bar and stand on it with the balls of your feet.',
      'With the bar on your upper back, lower your heels below the step.',
      'Rise onto your toes and hold for a second.',
    ],
    es: {
      name: 'Elevación de talones en máquina Smith',
      steps: [
        'Pon un escalón bajo debajo de la barra y apoya la parte delantera de los pies.',
        'Con la barra en la parte alta de la espalda, baja los talones por debajo del escalón.',
        'Sube de puntillas y aguanta un segundo.',
      ],
    },
  },
])
