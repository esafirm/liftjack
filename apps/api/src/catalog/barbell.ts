import { withEquipment } from './entry.ts'

export const barbell = withEquipment('barbell', [
  {
    slug: 'barbell-bench-press', name: 'Barbell Bench Press', muscle: 'chest', also: ['triceps', 'shoulders'],
    steps: [
      'Lie with your eyes under the bar, feet flat, and squeeze your shoulder blades together and down.',
      'Grip a little wider than your shoulders and lift the bar out until it is over your shoulders.',
      'Lower it under control to the lower chest, with your elbows at about 45 degrees to your sides.',
      'Press up and slightly back until your arms are straight. Use a spotter or safety pins for hard sets.',
    ],
    es: {
      name: 'Press de banca con barra',
      steps: [
        'Túmbate con los ojos debajo de la barra, los pies apoyados y las escápulas juntas y hacia abajo.',
        'Agarra un poco más ancho que los hombros y saca la barra hasta tenerla sobre ellos.',
        'Bájala con control a la parte baja del pecho, con los codos a unos 45 grados del cuerpo.',
        'Empuja hacia arriba y un poco hacia atrás hasta estirar los brazos. En series duras usa un ayudante o los topes.',
      ],
    },
  },
  {
    slug: 'incline-barbell-bench-press', name: 'Incline Barbell Bench Press', muscle: 'chest', also: ['shoulders', 'triceps'],
    steps: [
      'Set the bench to about 30 degrees and pull your shoulder blades back against it.',
      'Lower the bar to the upper chest, just below the collarbones.',
      'Press straight up until the bar is over your shoulders, without lifting your hips.',
    ],
    es: {
      name: 'Press inclinado con barra',
      steps: [
        'Pon el banco a unos 30 grados y pega las escápulas al respaldo.',
        'Baja la barra a la parte alta del pecho, justo debajo de las clavículas.',
        'Empuja en vertical hasta tener la barra sobre los hombros, sin levantar la cadera.',
      ],
    },
  },
  {
    slug: 'decline-barbell-bench-press', name: 'Decline Barbell Bench Press', muscle: 'chest', also: ['triceps', 'shoulders'],
    steps: [
      'Hook your legs under the pads before you lie back, and have someone hand you the bar if you can.',
      'Lower the bar to the bottom of your chest with your elbows slightly tucked.',
      'Press up until your arms are straight, then rack the bar before you sit up.',
    ],
    es: {
      name: 'Press declinado con barra',
      steps: [
        'Engancha las piernas en los rodillos antes de tumbarte y, si puedes, pide que te pasen la barra.',
        'Baja la barra a la parte inferior del pecho con los codos algo recogidos.',
        'Empuja hasta estirar los brazos y deja la barra en el soporte antes de incorporarte.',
      ],
    },
  },
  {
    slug: 'close-grip-bench-press', name: 'Close-Grip Bench Press', muscle: 'triceps', also: ['chest', 'shoulders'],
    steps: [
      'Lie as for a bench press and grip the bar at shoulder width. Narrower only strains the wrists.',
      'Lower it to the lower chest with your elbows close to your sides.',
      'Press until your elbows are straight and squeeze the triceps.',
    ],
    es: {
      name: 'Press de banca agarre cerrado',
      steps: [
        'Túmbate como en el press de banca y agarra la barra a la anchura de los hombros. Más cerrado solo castiga las muñecas.',
        'Bájala a la parte baja del pecho con los codos pegados al cuerpo.',
        'Empuja hasta estirar los codos y aprieta los tríceps.',
      ],
    },
  },
  {
    slug: 'wide-grip-bench-press', name: 'Wide-Grip Bench Press', muscle: 'chest', also: ['shoulders', 'triceps'],
    steps: [
      'Grip the bar a hand wider than your usual bench press on each side.',
      'Keep your shoulder blades pinned back and lower the bar slowly to mid chest.',
      'Press up without letting your shoulders roll forward. Go lighter if the front of the shoulder hurts.',
    ],
    es: {
      name: 'Press de banca agarre ancho',
      steps: [
        'Agarra la barra un palmo más abierto por lado que en tu press de banca normal.',
        'Mantén las escápulas juntas y baja la barra despacio a la mitad del pecho.',
        'Empuja sin que los hombros se vayan hacia delante. Baja el peso si te molesta la parte anterior del hombro.',
      ],
    },
  },
  {
    slug: 'barbell-floor-press', name: 'Barbell Floor Press', muscle: 'triceps', also: ['chest', 'shoulders'],
    steps: [
      'Lie on the floor inside a rack with the bar just within reach of your straight arms.',
      'Lower the bar until your upper arms touch the floor softly, and pause there.',
      'Press back up without bouncing your elbows off the floor.',
    ],
    es: {
      name: 'Press en el suelo con barra',
      steps: [
        'Túmbate en el suelo dentro del rack, con la barra al alcance de los brazos estirados.',
        'Baja la barra hasta que los brazos toquen el suelo con suavidad y haz una pausa.',
        'Empuja hacia arriba sin rebotar los codos en el suelo.',
      ],
    },
  },
  {
    slug: 'barbell-squat', name: 'Barbell Squat', muscle: 'quadriceps', also: ['glutes', 'hamstrings', 'lower-back'],
    steps: [
      'Rest the bar on your upper back, not your neck, and step back with your feet about shoulder width apart.',
      'Take a deep breath, brace your stomach, and sit down between your hips.',
      'Go as low as you can with your heels down and your back flat, knees in line with your toes.',
      'Drive up through the whole foot. Set the safety bars just below your lowest point.',
    ],
    es: {
      name: 'Sentadilla con barra',
      steps: [
        'Apoya la barra en la parte alta de la espalda, no en el cuello, y da un paso atrás con los pies a la anchura de los hombros.',
        'Toma aire, aprieta el abdomen y baja como si te sentaras entre las caderas.',
        'Baja todo lo que puedas con los talones apoyados y la espalda recta, con las rodillas alineadas con los pies.',
        'Sube empujando con todo el pie. Coloca los topes justo por debajo de tu punto más bajo.',
      ],
    },
  },
  {
    slug: 'front-squat', name: 'Front Squat', muscle: 'quadriceps', also: ['glutes', 'abdominals'],
    steps: [
      'Rest the bar on the front of your shoulders with your elbows high and your fingertips under it.',
      'Brace and squat straight down, keeping your chest up and your elbows lifted.',
      'Stand up leading with your elbows. If you tip forward, let the bar drop in front of you.',
    ],
    es: {
      name: 'Sentadilla frontal con barra',
      steps: [
        'Apoya la barra sobre la parte delantera de los hombros, con los codos altos y las puntas de los dedos debajo.',
        'Aprieta el abdomen y baja en vertical, con el pecho arriba y los codos levantados.',
        'Sube empezando por los codos. Si te vas hacia delante, suelta la barra por delante.',
      ],
    },
  },
  {
    slug: 'box-squat', name: 'Box Squat', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Place a sturdy box behind you at about knee height and set up as for a barbell squat.',
      'Push your hips back and sit onto the box under control, without dropping.',
      'Stay braced for a moment on the box, then stand up without rocking.',
    ],
    es: {
      name: 'Sentadilla al cajón',
      steps: [
        'Pon detrás un cajón firme a la altura de la rodilla y colócate como en la sentadilla con barra.',
        'Lleva la cadera atrás y siéntate en el cajón con control, sin dejarte caer.',
        'Mantén la tensión un instante sentado y levántate sin balancearte.',
      ],
    },
  },
  {
    slug: 'pause-squat', name: 'Pause Squat', muscle: 'quadriceps', also: ['glutes', 'lower-back'],
    steps: [
      'Use about 70 to 80 percent of your usual squat weight.',
      'Squat to your full depth and hold still for two seconds, staying tight.',
      'Drive up without bouncing first.',
    ],
    es: {
      name: 'Sentadilla con pausa',
      steps: [
        'Usa entre el 70 y el 80 por ciento de tu peso habitual de sentadilla.',
        'Baja hasta tu profundidad completa y quédate quieto dos segundos sin perder tensión.',
        'Sube con fuerza, sin rebote previo.',
      ],
    },
  },
  {
    slug: 'safety-bar-squat', name: 'Safety Bar Squat', muscle: 'quadriceps', also: ['glutes', 'middle-back'],
    steps: [
      'Set the padded yoke on your upper back and hold the handles lightly.',
      'Brace and squat down, fighting the pull of the bar that wants to round you forward.',
      'Push your upper back into the pad as you stand up.',
    ],
    es: {
      name: 'Sentadilla con barra de seguridad',
      steps: [
        'Apoya el yugo acolchado en la parte alta de la espalda y sujeta las asas sin apretar.',
        'Aprieta el abdomen y baja resistiendo la barra, que tiende a encorvarte hacia delante.',
        'Empuja la espalda contra la almohadilla al subir.',
      ],
    },
  },
  {
    slug: 'overhead-squat', name: 'Overhead Squat', muscle: 'quadriceps', also: ['shoulders', 'glutes', 'abdominals'], category: 'olympic-weightlifting',
    steps: [
      'Hold the bar overhead with a wide grip, arms locked and the bar over the back of your head.',
      'Push up into the bar the whole time while you squat slowly as low as you can control.',
      'Stand up with the bar still over your midfoot. Learn it with an empty bar or a stick.',
    ],
    es: {
      name: 'Sentadilla overhead',
      steps: [
        'Sujeta la barra por encima de la cabeza con agarre ancho, los brazos bloqueados y la barra sobre la nuca.',
        'Empuja la barra hacia arriba todo el tiempo mientras bajas despacio hasta donde controles.',
        'Sube con la barra siempre sobre la mitad del pie. Apréndela con la barra vacía o un palo.',
      ],
    },
  },
  {
    slug: 'zercher-squat', name: 'Zercher Squat', muscle: 'quadriceps', also: ['glutes', 'abdominals', 'biceps'],
    steps: [
      'Hold the bar in the crook of your elbows with a pad or towel around it, fists close to your chest.',
      'Keep the bar tight to your body and squat down between your knees.',
      'Stand up with your chest high.',
    ],
    es: {
      name: 'Sentadilla Zercher',
      steps: [
        'Sujeta la barra en el pliegue de los codos, con una almohadilla o toalla, y los puños cerca del pecho.',
        'Mantén la barra pegada al cuerpo y baja entre las rodillas.',
        'Sube con el pecho alto.',
      ],
    },
  },
  {
    slug: 'barbell-lunge', name: 'Barbell Lunge', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Stand with the bar on your upper back and your feet hip width apart.',
      'Step forward and lower until your back knee almost touches the floor.',
      'Push off the front foot to come back to standing, then change legs.',
    ],
    es: {
      name: 'Zancada con barra',
      steps: [
        'Ponte de pie con la barra en la parte alta de la espalda y los pies a la anchura de la cadera.',
        'Da un paso adelante y baja hasta que la rodilla de atrás casi toque el suelo.',
        'Empuja con el pie de delante para volver y cambia de pierna.',
      ],
    },
  },
  {
    slug: 'barbell-walking-lunge', name: 'Barbell Walking Lunge', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Put the bar on your upper back and check that you have a clear path ahead.',
      'Step forward, lower your back knee close to the floor, then bring the back foot through into the next step.',
      'Keep your steps hip width apart so you don’t lose balance.',
    ],
    es: {
      name: 'Zancada caminando con barra',
      steps: [
        'Coloca la barra en la parte alta de la espalda y comprueba que tienes el camino libre.',
        'Da un paso, acerca la rodilla de atrás al suelo y pasa esa pierna directamente al paso siguiente.',
        'Mantén los pies separados a la anchura de la cadera para no perder el equilibrio.',
      ],
    },
  },
  {
    slug: 'barbell-step-up', name: 'Barbell Step-Up', muscle: 'quadriceps', also: ['glutes', 'hamstrings'],
    steps: [
      'Stand with the bar on your upper back in front of a stable box no higher than your knee.',
      'Place one whole foot on the box and stand up on that leg.',
      'Lower yourself slowly with the same leg instead of jumping down.',
    ],
    es: {
      name: 'Subida al cajón con barra',
      steps: [
        'Con la barra en la parte alta de la espalda, ponte frente a un cajón estable que no pase de la rodilla.',
        'Apoya un pie entero en el cajón y sube con esa pierna.',
        'Baja despacio con la misma pierna en lugar de dejarte caer.',
      ],
    },
  },
  {
    slug: 'barbell-deadlift', name: 'Barbell Deadlift', muscle: 'hamstrings', also: ['glutes', 'lower-back', 'traps', 'forearms'],
    steps: [
      'Stand with the bar over the middle of your feet and grip it just outside your legs.',
      'Bring your shins to the bar, lift your chest and flatten your back.',
      'Brace, then push the floor away and keep the bar against your legs all the way up.',
      'Stand tall without leaning back. Lower the bar by pushing your hips back first.',
    ],
    es: {
      name: 'Peso muerto con barra',
      steps: [
        'Ponte con la barra sobre la mitad del pie y agárrala justo por fuera de las piernas.',
        'Acerca las espinillas a la barra, saca el pecho y pon la espalda recta.',
        'Aprieta el abdomen y empuja el suelo, con la barra pegada a las piernas todo el recorrido.',
        'Termina erguido sin echarte atrás. Para bajar, lleva primero la cadera hacia atrás.',
      ],
    },
  },
  {
    slug: 'romanian-deadlift', name: 'Romanian Deadlift', muscle: 'hamstrings', also: ['glutes', 'lower-back'],
    steps: [
      'Stand holding the bar at your thighs with your knees slightly bent.',
      'Push your hips back and slide the bar down your legs with a flat back.',
      'Stop when you feel a strong stretch in your hamstrings, usually just below the knee.',
      'Push your hips forward to stand up again.',
    ],
    es: {
      name: 'Peso muerto rumano con barra',
      steps: [
        'De pie, sujeta la barra a la altura de los muslos con las rodillas ligeramente flexionadas.',
        'Lleva la cadera atrás y desliza la barra por las piernas con la espalda recta.',
        'Para cuando notes un buen estiramiento en los isquios, normalmente justo debajo de la rodilla.',
        'Lleva la cadera adelante para volver a ponerte de pie.',
      ],
    },
  },
  {
    slug: 'stiff-leg-deadlift', name: 'Stiff-Leg Deadlift', muscle: 'hamstrings', also: ['lower-back', 'glutes'],
    steps: [
      'Stand close to the bar with your legs almost straight, without locking your knees.',
      'Hinge at the hips with a flat back and take the bar from the floor or low blocks.',
      'Rise by squeezing your hamstrings and glutes. Use less weight than on a normal deadlift.',
    ],
    es: {
      name: 'Peso muerto piernas rígidas',
      steps: [
        'Ponte cerca de la barra con las piernas casi rectas, sin bloquear las rodillas.',
        'Inclínate desde la cadera con la espalda recta y toma la barra del suelo o de unos tacos bajos.',
        'Sube apretando isquios y glúteos. Usa menos peso que en el peso muerto normal.',
      ],
    },
  },
  {
    slug: 'sumo-deadlift', name: 'Sumo Deadlift', muscle: 'glutes', also: ['quadriceps', 'hamstrings', 'adductors', 'lower-back'],
    steps: [
      'Take a wide stance with your toes turned out and grip the bar between your legs.',
      'Drop your hips, lift your chest and push your knees out over your toes.',
      'Push the floor apart and stand up with the bar close to you.',
    ],
    es: {
      name: 'Peso muerto sumo',
      steps: [
        'Abre bien las piernas con las puntas hacia fuera y agarra la barra por dentro de las rodillas.',
        'Baja la cadera, saca el pecho y lleva las rodillas hacia fuera, en línea con los pies.',
        'Empuja como si separaras el suelo y levántate con la barra pegada al cuerpo.',
      ],
    },
  },
  {
    slug: 'trap-bar-deadlift', name: 'Trap Bar Deadlift', muscle: 'quadriceps', also: ['glutes', 'hamstrings', 'traps'],
    steps: [
      'Stand in the middle of the bar and grip the handles at their centre.',
      'Bend your hips and knees, flatten your back and brace.',
      'Stand up by pushing through your whole foot, then lower the bar the same way.',
    ],
    es: {
      name: 'Peso muerto con barra hexagonal',
      steps: [
        'Colócate en el centro de la barra y agarra las asas por la mitad.',
        'Flexiona cadera y rodillas, pon la espalda recta y aprieta el abdomen.',
        'Levántate empujando con todo el pie y baja la barra de la misma forma.',
      ],
    },
  },
  {
    slug: 'deficit-deadlift', name: 'Deficit Deadlift', muscle: 'hamstrings', also: ['glutes', 'lower-back', 'quadriceps'],
    steps: [
      'Stand on a firm plate or platform 3 to 5 cm high with the bar over your midfoot.',
      'Get lower than usual to reach the bar while keeping your back flat.',
      'Lift as in a normal deadlift. Use a lower platform if your back rounds.',
    ],
    es: {
      name: 'Peso muerto en déficit',
      steps: [
        'Súbete a un disco o plataforma firme de 3 a 5 cm, con la barra sobre la mitad del pie.',
        'Baja más de lo habitual para llegar a la barra sin perder la espalda recta.',
        'Levanta como en el peso muerto normal. Usa menos altura si se te redondea la espalda.',
      ],
    },
  },
  {
    slug: 'rack-pull', name: 'Rack Pull', muscle: 'lower-back', also: ['glutes', 'hamstrings', 'traps'],
    steps: [
      'Set the bar on the rack pins at about knee height.',
      'Hinge at the hips, grip the bar and set a flat back.',
      'Push your hips forward to stand tall, then return the bar to the pins under control.',
    ],
    es: {
      name: 'Rack pull con barra',
      steps: [
        'Coloca la barra en los soportes del rack, más o menos a la altura de la rodilla.',
        'Inclínate desde la cadera, agarra la barra y pon la espalda recta.',
        'Lleva la cadera adelante hasta quedar erguido y devuelve la barra a los soportes con control.',
      ],
    },
  },
  {
    slug: 'good-morning', name: 'Good Morning', muscle: 'hamstrings', also: ['lower-back', 'glutes'],
    steps: [
      'Stand with a light bar on your upper back and soften your knees.',
      'Push your hips back and lean forward with a flat back until your hamstrings stop you.',
      'Bring your hips forward to stand up. Add weight slowly on this one.',
    ],
    es: {
      name: 'Buenos días con barra',
      steps: [
        'Ponte de pie con una barra ligera en la parte alta de la espalda y las rodillas algo flexionadas.',
        'Lleva la cadera atrás e inclínate con la espalda recta hasta que los isquios te frenen.',
        'Lleva la cadera adelante para subir. Aumenta el peso poco a poco en este ejercicio.',
      ],
    },
  },
  {
    slug: 'hip-thrust', name: 'Barbell Hip Thrust', muscle: 'glutes', also: ['hamstrings', 'quadriceps'],
    steps: [
      'Sit with your upper back against a bench and roll a padded bar over your hips.',
      'Plant your feet so your shins are vertical at the top, and tuck your chin.',
      'Push through your heels until your hips are level with your knees, and squeeze your glutes.',
      'Lower your hips without letting your lower back arch.',
    ],
    es: {
      name: 'Hip thrust con barra',
      steps: [
        'Siéntate con la parte alta de la espalda en un banco y pon la barra acolchada sobre la cadera.',
        'Coloca los pies para que las espinillas queden verticales arriba, y mete la barbilla.',
        'Empuja con los talones hasta alinear la cadera con las rodillas y aprieta los glúteos.',
        'Baja la cadera sin arquear la zona lumbar.',
      ],
    },
  },
  {
    slug: 'barbell-glute-bridge', name: 'Barbell Glute Bridge', muscle: 'glutes', also: ['hamstrings'],
    steps: [
      'Lie on the floor with your knees bent and a padded bar across your hips.',
      'Hold the bar still and push through your heels to lift your hips.',
      'Squeeze your glutes at the top for a second, then lower slowly.',
    ],
    es: {
      name: 'Puente de glúteos con barra',
      steps: [
        'Túmbate en el suelo con las rodillas flexionadas y una barra acolchada sobre la cadera.',
        'Sujeta la barra y empuja con los talones para levantar la cadera.',
        'Aprieta los glúteos un segundo arriba y baja despacio.',
      ],
    },
  },
  {
    slug: 'overhead-press', name: 'Overhead Press', muscle: 'shoulders', also: ['triceps', 'abdominals'],
    steps: [
      'Hold the bar on your front shoulders with your hands just outside them and your forearms vertical.',
      'Squeeze your glutes and stomach so your lower back doesn’t arch.',
      'Press the bar straight up, moving your head back a little to let it pass.',
      'Finish with straight arms and the bar over your midfoot, then lower it to your shoulders.',
    ],
    es: {
      name: 'Press militar de pie con barra',
      steps: [
        'Sujeta la barra sobre los hombros, con las manos justo por fuera y los antebrazos verticales.',
        'Aprieta glúteos y abdomen para no arquear la zona lumbar.',
        'Empuja la barra en vertical y aparta un poco la cabeza para dejarla pasar.',
        'Termina con los brazos rectos y la barra sobre la mitad del pie, y bájala a los hombros.',
      ],
    },
  },
  {
    slug: 'seated-barbell-overhead-press', name: 'Seated Barbell Overhead Press', muscle: 'shoulders', also: ['triceps'],
    steps: [
      'Sit on a bench with a near vertical back rest and your feet flat on the floor.',
      'Unrack the bar and lower it to chin height with your elbows under it.',
      'Press overhead until your arms are straight, keeping your back against the pad.',
    ],
    es: {
      name: 'Press militar sentado con barra',
      steps: [
        'Siéntate en un banco con el respaldo casi vertical y los pies apoyados en el suelo.',
        'Saca la barra y bájala a la altura de la barbilla, con los codos debajo.',
        'Empuja por encima de la cabeza hasta estirar los brazos, con la espalda en el respaldo.',
      ],
    },
  },
  {
    slug: 'push-press', name: 'Push Press', muscle: 'shoulders', also: ['triceps', 'quadriceps', 'glutes'],
    steps: [
      'Hold the bar on your front shoulders and stand with your feet hip width apart.',
      'Dip a few centimetres by bending your knees, with your chest upright.',
      'Drive up hard with your legs and finish the press with your arms.',
      'Bend your knees a little as you lower the bar back to your shoulders.',
    ],
    es: {
      name: 'Push press con barra',
      steps: [
        'Sujeta la barra sobre los hombros con los pies a la anchura de la cadera.',
        'Baja unos centímetros flexionando las rodillas, con el torso vertical.',
        'Empuja fuerte con las piernas y termina el press con los brazos.',
        'Flexiona un poco las rodillas al devolver la barra a los hombros.',
      ],
    },
  },
  {
    slug: 'landmine-press', name: 'Landmine Press', muscle: 'shoulders', also: ['chest', 'triceps'],
    steps: [
      'Put one end of the bar in a landmine or a corner and hold the other end at one shoulder.',
      'Brace and press the bar up and forward until your arm is straight.',
      'Lower it slowly to the shoulder without twisting, then change sides.',
    ],
    es: {
      name: 'Press landmine',
      steps: [
        'Fija un extremo de la barra en un landmine o una esquina y sujeta el otro a la altura del hombro.',
        'Aprieta el abdomen y empuja la barra hacia arriba y adelante hasta estirar el brazo.',
        'Bájala despacio al hombro sin girar el torso y cambia de lado.',
      ],
    },
  },
  {
    slug: 'barbell-row', name: 'Barbell Row', muscle: 'middle-back', also: ['lats', 'biceps', 'lower-back'],
    steps: [
      'Hold the bar and lean forward from the hips until your torso is close to parallel with the floor.',
      'Keep your back flat and your knees slightly bent.',
      'Pull the bar to your lower ribs with your elbows going back.',
      'Lower it until your arms are straight, without swinging your torso.',
    ],
    es: {
      name: 'Remo con barra',
      steps: [
        'Sujeta la barra e inclínate desde la cadera hasta tener el torso casi paralelo al suelo.',
        'Mantén la espalda recta y las rodillas algo flexionadas.',
        'Lleva la barra a las costillas bajas con los codos hacia atrás.',
        'Bájala hasta estirar los brazos sin balancear el torso.',
      ],
    },
  },
  {
    slug: 'pendlay-row', name: 'Pendlay Row', muscle: 'middle-back', also: ['lats', 'biceps', 'lower-back'],
    steps: [
      'Stand over the bar with your torso parallel to the floor and your back flat.',
      'Pull the bar fast from the floor to your lower chest.',
      'Return it to the floor and let it stop completely before the next rep.',
    ],
    es: {
      name: 'Remo Pendlay',
      steps: [
        'Colócate sobre la barra con el torso paralelo al suelo y la espalda recta.',
        'Tira de la barra con velocidad desde el suelo hasta la parte baja del pecho.',
        'Devuélvela al suelo y deja que se pare por completo antes de repetir.',
      ],
    },
  },
  {
    slug: 't-bar-row', name: 'T-Bar Row', muscle: 'middle-back', also: ['lats', 'biceps', 'lower-back'],
    steps: [
      'Stand over the bar, hinge at the hips with a flat back and take the handle.',
      'Pull the weight to your upper stomach and squeeze your shoulder blades together.',
      'Lower it slowly until your arms are straight.',
    ],
    es: {
      name: 'Remo en barra T',
      steps: [
        'Colócate sobre la barra, inclínate desde la cadera con la espalda recta y toma el agarre.',
        'Lleva el peso a la parte alta del abdomen y junta las escápulas.',
        'Bájalo despacio hasta estirar los brazos.',
      ],
    },
  },
  {
    slug: 'barbell-upright-row', name: 'Barbell Upright Row', muscle: 'shoulders', also: ['traps', 'biceps'],
    steps: [
      'Hold the bar in front of your thighs with your hands at least shoulder width apart.',
      'Lift it close to your body, leading with your elbows, up to the lower chest.',
      'Stop before your elbows pass your shoulders, and lower it slowly.',
    ],
    es: {
      name: 'Remo al mentón con barra',
      steps: [
        'Sujeta la barra delante de los muslos con las manos al menos a la anchura de los hombros.',
        'Súbela pegada al cuerpo, guiando con los codos, hasta la parte baja del pecho.',
        'Para antes de que los codos pasen de los hombros y baja despacio.',
      ],
    },
  },
  {
    slug: 'barbell-shrug', name: 'Barbell Shrug', muscle: 'traps', also: ['forearms'],
    steps: [
      'Stand tall holding the bar with straight arms.',
      'Lift your shoulders straight up towards your ears, without rolling them.',
      'Hold for a second and lower slowly.',
    ],
    es: {
      name: 'Encogimientos con barra',
      steps: [
        'Ponte erguido con la barra y los brazos rectos.',
        'Sube los hombros en vertical hacia las orejas, sin hacer círculos.',
        'Aguanta un segundo y baja despacio.',
      ],
    },
  },
  {
    slug: 'barbell-curl', name: 'Barbell Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Stand with the bar at your thighs, palms forward and elbows at your sides.',
      'Curl the bar up without moving your elbows forward or swinging your back.',
      'Lower it until your arms are straight.',
    ],
    es: {
      name: 'Curl de bíceps con barra',
      steps: [
        'De pie, con la barra en los muslos, las palmas hacia delante y los codos pegados al cuerpo.',
        'Sube la barra sin adelantar los codos ni balancear la espalda.',
        'Bájala hasta estirar los brazos.',
      ],
    },
  },
  {
    slug: 'preacher-curl', name: 'Preacher Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Rest the backs of your upper arms on the pad with your armpits close to its top edge.',
      'Lower the bar slowly until your elbows are almost straight, without dropping into the stretch.',
      'Curl up until your forearms are nearly vertical.',
    ],
    es: {
      name: 'Curl predicador con barra',
      steps: [
        'Apoya la parte posterior de los brazos en el banco, con las axilas cerca del borde superior.',
        'Baja la barra despacio hasta casi estirar los codos, sin dejarla caer en el estiramiento.',
        'Sube hasta que los antebrazos queden casi verticales.',
      ],
    },
  },
  {
    slug: 'barbell-reverse-curl', name: 'Barbell Reverse Curl', muscle: 'forearms', also: ['biceps'],
    steps: [
      'Hold a light bar with your palms facing down and your elbows at your sides.',
      'Curl it up with your wrists straight.',
      'Lower it slowly to your thighs.',
    ],
    es: {
      name: 'Curl inverso con barra',
      steps: [
        'Sujeta una barra ligera con las palmas hacia abajo y los codos pegados al cuerpo.',
        'Súbela con las muñecas rectas.',
        'Bájala despacio hasta los muslos.',
      ],
    },
  },
  {
    slug: 'barbell-overhead-triceps-extension', name: 'Barbell Overhead Triceps Extension', muscle: 'triceps', also: ['shoulders'],
    steps: [
      'Hold a light bar overhead with your hands closer than shoulder width.',
      'Bend only your elbows and lower the bar behind your head.',
      'Straighten your arms without flaring your elbows or arching your back.',
    ],
    es: {
      name: 'Extensión de tríceps sobre la cabeza con barra',
      steps: [
        'Sujeta una barra ligera por encima de la cabeza con las manos más juntas que los hombros.',
        'Flexiona solo los codos y baja la barra por detrás de la cabeza.',
        'Estira los brazos sin abrir los codos ni arquear la espalda.',
      ],
    },
  },
  {
    slug: 'barbell-wrist-curl', name: 'Barbell Wrist Curl', muscle: 'forearms',
    steps: [
      'Sit with your forearms on your thighs or a bench, palms up and wrists past the edge.',
      'Let the bar roll down towards your fingers.',
      'Close your hands and curl your wrists up as far as they go.',
    ],
    es: {
      name: 'Curl de muñeca con barra',
      steps: [
        'Siéntate con los antebrazos en los muslos o en un banco, palmas arriba y muñecas por fuera del borde.',
        'Deja rodar la barra hacia los dedos.',
        'Cierra las manos y flexiona las muñecas hacia arriba todo lo que puedas.',
      ],
    },
  },
  {
    slug: 'barbell-reverse-wrist-curl', name: 'Barbell Reverse Wrist Curl', muscle: 'forearms',
    steps: [
      'Rest your forearms on a bench with your palms down and your wrists past the edge.',
      'Lower the bar by bending your wrists.',
      'Raise the backs of your hands towards you. A very light bar is enough.',
    ],
    es: {
      name: 'Curl de muñeca inverso con barra',
      steps: [
        'Apoya los antebrazos en un banco con las palmas hacia abajo y las muñecas por fuera del borde.',
        'Baja la barra doblando las muñecas.',
        'Sube el dorso de las manos hacia ti. Basta con una barra muy ligera.',
      ],
    },
  },
  {
    slug: 'standing-barbell-calf-raise', name: 'Standing Barbell Calf Raise', muscle: 'calves',
    steps: [
      'Stand with the bar on your upper back and the balls of your feet on a low, stable step.',
      'Let your heels drop below the step for a stretch.',
      'Rise as high as you can on your toes and pause before you lower.',
    ],
    es: {
      name: 'Elevación de talones de pie con barra',
      steps: [
        'De pie, con la barra en la parte alta de la espalda, apoya la parte delantera de los pies en un escalón bajo y estable.',
        'Deja bajar los talones por debajo del escalón para estirar.',
        'Sube de puntillas todo lo que puedas y haz una pausa antes de bajar.',
      ],
    },
  },
  {
    slug: 'power-clean', name: 'Power Clean', muscle: 'quadriceps', also: ['hamstrings', 'glutes', 'traps', 'shoulders'], category: 'olympic-weightlifting',
    steps: [
      'Start like a deadlift, with a flat back and your shoulders slightly over the bar.',
      'Lift smoothly past the knees, then jump up and shrug with the bar close to you.',
      'Turn your elbows under fast and catch the bar on your shoulders in a shallow squat.',
      'Stand up, then lower the bar to your thighs and the floor. Practise with light weight first.',
    ],
    es: {
      name: 'Cargada de potencia',
      steps: [
        'Empieza como en el peso muerto, con la espalda recta y los hombros algo por delante de la barra.',
        'Sube con suavidad hasta pasar las rodillas y entonces salta y encoge los hombros con la barra pegada.',
        'Gira rápido los codos por debajo y recibe la barra en los hombros con una sentadilla corta.',
        'Ponte de pie y baja la barra a los muslos y al suelo. Practica antes con poco peso.',
      ],
    },
  },
  {
    slug: 'hang-clean', name: 'Hang Clean', muscle: 'quadriceps', also: ['hamstrings', 'glutes', 'traps', 'shoulders'], category: 'olympic-weightlifting',
    steps: [
      'Stand holding the bar, then hinge until it is just above your knees.',
      'Extend your hips hard and shrug, letting the bar rise close to your body.',
      'Drop under it and catch it on your shoulders with high elbows, then stand up.',
    ],
    es: {
      name: 'Cargada colgante',
      steps: [
        'De pie con la barra, inclínate desde la cadera hasta tenerla justo encima de las rodillas.',
        'Extiende la cadera con fuerza y encoge los hombros para que la barra suba pegada al cuerpo.',
        'Métete debajo, recíbela en los hombros con los codos altos y ponte de pie.',
      ],
    },
  },
  {
    slug: 'clean-and-jerk', name: 'Clean and Jerk', muscle: 'quadriceps', also: ['shoulders', 'glutes', 'hamstrings', 'triceps'], category: 'olympic-weightlifting',
    steps: [
      'Clean the bar from the floor to your shoulders and stand up.',
      'Dip a little with your chest upright, then drive the bar up with your legs.',
      'Split or bend your legs to catch it overhead with locked arms.',
      'Bring your feet together under the bar before you lower it.',
    ],
    es: {
      name: 'Dos tiempos',
      steps: [
        'Haz una cargada desde el suelo hasta los hombros y ponte de pie.',
        'Baja un poco con el torso vertical y empuja la barra con las piernas.',
        'Abre o flexiona las piernas para recibirla arriba con los brazos bloqueados.',
        'Junta los pies bajo la barra antes de bajarla.',
      ],
    },
  },
  {
    slug: 'snatch', name: 'Snatch', muscle: 'quadriceps', also: ['shoulders', 'glutes', 'hamstrings', 'traps'], category: 'olympic-weightlifting',
    steps: [
      'Take a wide grip and lift the bar from the floor with a flat back.',
      'Once it passes your knees, extend your hips hard and pull yourself under the bar.',
      'Catch it overhead with locked arms in a squat, then stand up.',
      'Use bumper plates and learn to drop the bar safely in front of or behind you.',
    ],
    es: {
      name: 'Arrancada',
      steps: [
        'Toma un agarre ancho y levanta la barra del suelo con la espalda recta.',
        'Cuando pase las rodillas, extiende la cadera con fuerza y métete debajo de la barra.',
        'Recíbela arriba con los brazos bloqueados en sentadilla y ponte de pie.',
        'Usa discos bumper y aprende a soltar la barra con seguridad por delante o por detrás.',
      ],
    },
  },
  {
    slug: 'barbell-thruster', name: 'Barbell Thruster', muscle: 'quadriceps', also: ['shoulders', 'glutes', 'triceps'],
    steps: [
      'Hold the bar on your front shoulders with your elbows high.',
      'Squat to full depth, then stand up fast.',
      'Use that speed to press the bar overhead in one movement.',
    ],
    es: {
      name: 'Thruster con barra',
      steps: [
        'Sujeta la barra sobre los hombros con los codos altos.',
        'Baja a una sentadilla completa y sube rápido.',
        'Aprovecha esa velocidad para llevar la barra por encima de la cabeza en un solo movimiento.',
      ],
    },
  },
])

export const ezBar = withEquipment('e-z-curl-bar', [
  {
    slug: 'ez-bar-curl', name: 'EZ Bar Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Hold the angled parts of the bar with your elbows at your sides.',
      'Curl the bar to shoulder height without leaning back.',
      'Lower it slowly until your arms are straight.',
    ],
    es: {
      name: 'Curl con barra Z',
      steps: [
        'Agarra las partes anguladas de la barra con los codos pegados al cuerpo.',
        'Sube la barra a la altura de los hombros sin echarte atrás.',
        'Bájala despacio hasta estirar los brazos.',
      ],
    },
  },
  {
    slug: 'ez-bar-preacher-curl', name: 'EZ Bar Preacher Curl', muscle: 'biceps', also: ['forearms'],
    steps: [
      'Sit at the preacher bench with your upper arms flat on the pad.',
      'Curl the bar up without lifting your elbows from the pad.',
      'Take about three seconds to lower it, and stop just short of straight.',
    ],
    es: {
      name: 'Curl predicador con barra Z',
      steps: [
        'Siéntate en el banco predicador con los brazos bien apoyados.',
        'Sube la barra sin despegar los codos de la almohadilla.',
        'Tarda unos tres segundos en bajar y para justo antes de estirar del todo.',
      ],
    },
  },
  {
    slug: 'skullcrusher', name: 'EZ Bar Skullcrusher', muscle: 'triceps', also: ['shoulders'],
    steps: [
      'Lie on a bench and hold the bar over your shoulders with straight arms.',
      'Bend your elbows and lower the bar slowly to just behind the top of your head.',
      'Straighten your arms while your upper arms stay still.',
    ],
    es: {
      name: 'Press francés con barra Z',
      steps: [
        'Túmbate en un banco y sujeta la barra sobre los hombros con los brazos rectos.',
        'Flexiona los codos y baja la barra despacio hasta justo detrás de la coronilla.',
        'Estira los brazos sin mover la parte superior.',
      ],
    },
  },
])
