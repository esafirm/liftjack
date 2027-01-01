import { withEquipment } from './entry.ts'

export const bodyweight = withEquipment('body-only', [
  {
    slug: 'pushup', name: 'Push-Up', muscle: 'chest', also: ['triceps', 'shoulders', 'abdominals'], tracking: 'reps',
    steps: [
      'Put your hands a little wider than your shoulders and make a straight line from head to heels.',
      'Lower your chest close to the floor with your elbows at about 45 degrees.',
      'Push up without letting your hips sag.',
    ],
    es: {
      name: 'Flexiones',
      steps: [
        'Apoya las manos algo más abiertas que los hombros y forma una línea recta de la cabeza a los talones.',
        'Baja el pecho cerca del suelo con los codos a unos 45 grados.',
        'Empuja hacia arriba sin dejar caer la cadera.',
      ],
    },
  },
  {
    slug: 'knee-pushup', name: 'Knee Push-Up', muscle: 'chest', also: ['triceps', 'shoulders'], tracking: 'reps',
    steps: [
      'Start on your hands and knees and walk your hands forward until your body is straight from head to knees.',
      'Lower your chest to the floor in one piece.',
      'Push up. Move on to full push-ups when you can do 15 clean reps.',
    ],
    es: {
      name: 'Flexiones de rodillas',
      steps: [
        'Empieza a cuatro patas y adelanta las manos hasta quedar recto de la cabeza a las rodillas.',
        'Baja el pecho al suelo con el cuerpo en bloque.',
        'Empuja. Pasa a las flexiones completas cuando hagas 15 repeticiones limpias.',
      ],
    },
  },
  {
    slug: 'incline-pushup', name: 'Incline Push-Up', muscle: 'chest', also: ['triceps', 'shoulders'], tracking: 'reps',
    steps: [
      'Place your hands on a stable bench or bar and walk your feet back.',
      'Lower your chest to the edge with a straight body.',
      'Push away. A higher surface makes it easier.',
    ],
    es: {
      name: 'Flexiones inclinadas',
      steps: [
        'Apoya las manos en un banco o barra estable y lleva los pies atrás.',
        'Baja el pecho hasta el borde con el cuerpo recto.',
        'Empuja. Cuanto más alta la superficie, más fácil.',
      ],
    },
  },
  {
    slug: 'decline-pushup', name: 'Decline Push-Up', muscle: 'chest', also: ['shoulders', 'triceps'], tracking: 'reps',
    steps: [
      'Put your feet on a bench and your hands on the floor under your shoulders.',
      'Keep your stomach tight and lower your head and chest towards the floor.',
      'Push up until your arms are straight.',
    ],
    es: {
      name: 'Flexiones declinadas',
      steps: [
        'Pon los pies en un banco y las manos en el suelo bajo los hombros.',
        'Mantén el abdomen apretado y baja la cabeza y el pecho hacia el suelo.',
        'Empuja hasta estirar los brazos.',
      ],
    },
  },
  {
    slug: 'diamond-pushup', name: 'Diamond Push-Up', muscle: 'triceps', also: ['chest', 'shoulders'], tracking: 'reps',
    steps: [
      'Put your hands close together under your chest, thumbs and index fingers almost touching.',
      'Lower your chest to your hands with your elbows close to your body.',
      'Push up. Move your hands a little apart if your wrists or elbows complain.',
    ],
    es: {
      name: 'Flexiones diamante',
      steps: [
        'Junta las manos bajo el pecho, con pulgares e índices casi tocándose.',
        'Baja el pecho a las manos con los codos cerca del cuerpo.',
        'Empuja. Separa un poco las manos si te molestan muñecas o codos.',
      ],
    },
  },
  {
    slug: 'pike-pushup', name: 'Pike Push-Up', muscle: 'shoulders', also: ['triceps', 'chest'], tracking: 'reps',
    steps: [
      'From a push-up position, walk your feet in and lift your hips high, so your body forms an upside-down V.',
      'Bend your elbows and lower the top of your head towards the floor in front of your hands.',
      'Push back up. Raise your feet on a box to make it harder.',
    ],
    es: {
      name: 'Flexiones pica',
      steps: [
        'Desde la posición de flexión, acerca los pies y sube la cadera hasta formar una V invertida.',
        'Flexiona los codos y baja la coronilla hacia el suelo, por delante de las manos.',
        'Empuja para volver. Sube los pies a un cajón para hacerlo más difícil.',
      ],
    },
  },
  {
    slug: 'handstand-pushup', name: 'Handstand Push-Up', muscle: 'shoulders', also: ['triceps', 'traps'], tracking: 'reps',
    steps: [
      'Kick up into a handstand against a wall with your hands shoulder width apart.',
      'Lower your head slowly to a mat.',
      'Press back up with your body tight. Be solid in pike push-ups before you try it.',
    ],
    es: {
      name: 'Flexiones haciendo el pino',
      steps: [
        'Sube al pino contra una pared con las manos a la anchura de los hombros.',
        'Baja la cabeza despacio hasta una colchoneta.',
        'Empuja con el cuerpo tenso. Domina antes las flexiones pica.',
      ],
    },
  },
  {
    slug: 'chest-dip', name: 'Chest Dip', muscle: 'chest', also: ['triceps', 'shoulders'], tracking: 'reps',
    steps: [
      'Hold yourself on the bars with straight arms, then lean your torso forward.',
      'Lower until your upper arms are about parallel with the floor, elbows slightly out.',
      'Push up. Stop higher if the front of your shoulders hurts.',
    ],
    es: {
      name: 'Fondos para pecho',
      steps: [
        'Sostente en las barras con los brazos estirados e inclina el torso hacia delante.',
        'Baja hasta que los brazos queden casi paralelos al suelo, con los codos algo abiertos.',
        'Empuja hacia arriba. Baja menos si te duele la parte anterior del hombro.',
      ],
    },
  },
  {
    slug: 'triceps-dip', name: 'Triceps Dip', muscle: 'triceps', also: ['chest', 'shoulders'], tracking: 'reps',
    steps: [
      'Support yourself on the bars with straight arms and your torso upright.',
      'Lower until your elbows are bent at 90 degrees, keeping them close to your body.',
      'Push up until your arms are straight.',
    ],
    es: {
      name: 'Fondos para tríceps',
      steps: [
        'Sostente en las barras con los brazos estirados y el torso vertical.',
        'Baja hasta flexionar los codos a 90 grados, pegados al cuerpo.',
        'Empuja hasta estirar los brazos.',
      ],
    },
  },
  {
    slug: 'weighted-dip', name: 'Weighted Dip', muscle: 'triceps', also: ['chest', 'shoulders'],
    steps: [
      'Hang a plate from a dip belt, or hold a dumbbell between your feet.',
      'Lower slowly until your upper arms are about parallel with the floor.',
      'Push up without swinging the weight.',
    ],
    es: {
      name: 'Fondos con lastre',
      steps: [
        'Cuelga un disco de un cinturón de lastre o sujeta una mancuerna entre los pies.',
        'Baja despacio hasta que los brazos queden casi paralelos al suelo.',
        'Empuja sin balancear el peso.',
      ],
    },
  },
  {
    slug: 'bench-dip', name: 'Bench Dip', muscle: 'triceps', also: ['shoulders', 'chest'], tracking: 'reps',
    steps: [
      'Put your hands on the edge of a bench behind you and your feet on the floor.',
      'Lower your hips close to the bench until your elbows are bent at 90 degrees, no deeper.',
      'Push up. Bend your knees to make it easier.',
    ],
    es: {
      name: 'Fondos en banco',
      steps: [
        'Apoya las manos en el borde de un banco detrás de ti y los pies en el suelo.',
        'Baja la cadera cerca del banco hasta flexionar los codos a 90 grados, no más.',
        'Empuja. Flexiona las rodillas para hacerlo más fácil.',
      ],
    },
  },
  {
    slug: 'pullup', name: 'Pull-Up', muscle: 'lats', also: ['biceps', 'middle-back'], tracking: 'reps',
    steps: [
      'Hang from the bar with your palms facing away, a little wider than your shoulders.',
      'Pull your shoulder blades down, then drive your elbows towards your ribs.',
      'Get your chin over the bar and lower yourself until your arms are straight.',
    ],
    es: {
      name: 'Dominadas',
      steps: [
        'Cuélgate de la barra con las palmas hacia fuera, algo más abierto que los hombros.',
        'Baja las escápulas y lleva los codos hacia las costillas.',
        'Pasa la barbilla por encima de la barra y baja hasta estirar los brazos.',
      ],
    },
  },
  {
    slug: 'weighted-pull-up', name: 'Weighted Pull-Up', muscle: 'lats', also: ['biceps', 'middle-back'],
    steps: [
      'Hang a plate or kettlebell from a dip belt.',
      'Start from a full hang and pull until your chin is over the bar.',
      'Lower in about two seconds. Log only the added weight.',
    ],
    es: {
      name: 'Dominadas con lastre',
      steps: [
        'Cuelga un disco o kettlebell de un cinturón de lastre.',
        'Empieza colgado del todo y sube hasta pasar la barbilla por la barra.',
        'Baja en unos dos segundos. Anota solo el peso añadido.',
      ],
    },
  },
  {
    slug: 'chin-up', name: 'Chin-Up', muscle: 'lats', also: ['biceps', 'middle-back'], tracking: 'reps',
    steps: [
      'Hang with your palms facing you and your hands at shoulder width.',
      'Pull up until your chin passes the bar, with your elbows in front of you.',
      'Lower slowly to a full hang.',
    ],
    es: {
      name: 'Dominadas supinas',
      steps: [
        'Cuélgate con las palmas hacia ti y las manos a la anchura de los hombros.',
        'Sube hasta pasar la barbilla por la barra, con los codos por delante.',
        'Baja despacio hasta quedar colgado del todo.',
      ],
    },
  },
  {
    slug: 'neutral-grip-pull-up', name: 'Neutral-Grip Pull-Up', muscle: 'lats', also: ['biceps', 'forearms'], tracking: 'reps',
    steps: [
      'Hang from parallel handles with your palms facing each other.',
      'Pull your chest towards your hands without kicking.',
      'Lower until your arms are straight.',
    ],
    es: {
      name: 'Dominadas agarre neutro',
      steps: [
        'Cuélgate de las asas paralelas con las palmas enfrentadas.',
        'Lleva el pecho hacia las manos sin patalear.',
        'Baja hasta estirar los brazos.',
      ],
    },
  },
  {
    slug: 'muscle-up', name: 'Muscle-Up', muscle: 'lats', also: ['triceps', 'chest', 'biceps'], tracking: 'reps',
    steps: [
      'Hang with a slight swing and pull hard, aiming the bar at your lower chest.',
      'Roll your chest over the bar and get your elbows above your hands.',
      'Push up until your arms are straight, then lower with control.',
    ],
    es: {
      name: 'Muscle-up en barra',
      steps: [
        'Cuélgate con un ligero balanceo y tira fuerte, buscando la barra con la parte baja del pecho.',
        'Pasa el pecho por encima de la barra y pon los codos sobre las manos.',
        'Empuja hasta estirar los brazos y baja con control.',
      ],
    },
  },
  {
    slug: 'inverted-row', name: 'Inverted Row', muscle: 'middle-back', also: ['lats', 'biceps'], tracking: 'reps',
    steps: [
      'Lie under a fixed bar set at waist height and grip it a little wider than your shoulders.',
      'Keep your body straight and pull your chest to the bar.',
      'Lower slowly. Bend your knees or raise the bar to make it easier.',
    ],
    es: {
      name: 'Remo invertido',
      steps: [
        'Túmbate bajo una barra fija a la altura de la cintura y agárrala algo más abierto que los hombros.',
        'Mantén el cuerpo recto y lleva el pecho a la barra.',
        'Baja despacio. Flexiona las rodillas o sube la barra para hacerlo más fácil.',
      ],
    },
  },
  {
    slug: 'scapular-pull-up', name: 'Scapular Pull-Up', muscle: 'traps', also: ['lats'], tracking: 'reps',
    steps: [
      'Hang from a bar with straight arms and relaxed shoulders.',
      'Pull your shoulder blades down and together without bending your elbows.',
      'Hold for a second and relax again.',
    ],
    es: {
      name: 'Dominadas escapulares',
      steps: [
        'Cuélgate de una barra con los brazos rectos y los hombros relajados.',
        'Baja y junta las escápulas sin flexionar los codos.',
        'Aguanta un segundo y vuelve a relajar.',
      ],
    },
  },
  {
    slug: 'dead-hang', name: 'Dead Hang', muscle: 'forearms', also: ['lats', 'shoulders'], tracking: 'time',
    steps: [
      'Hold a bar with both hands at shoulder width and lift your feet.',
      'Let your body hang long and breathe slowly.',
      'Step down before your hands slip.',
    ],
    es: {
      name: 'Colgarse de la barra',
      steps: [
        'Agarra una barra con las dos manos a la anchura de los hombros y levanta los pies.',
        'Deja el cuerpo colgando y respira despacio.',
        'Baja antes de que se te resbalen las manos.',
      ],
    },
  },
  {
    slug: 'bodyweight-squat', name: 'Bodyweight Squat', muscle: 'quadriceps', also: ['glutes', 'hamstrings'], tracking: 'reps',
    steps: [
      'Stand with your feet shoulder width apart and your toes slightly out.',
      'Sit down and back until your thighs are at least parallel with the floor.',
      'Keep your heels down and stand up tall.',
    ],
    es: {
      name: 'Sentadilla sin peso',
      steps: [
        'Ponte con los pies a la anchura de los hombros y las puntas algo hacia fuera.',
        'Siéntate hacia abajo y atrás hasta que los muslos queden al menos paralelos al suelo.',
        'Mantén los talones apoyados y sube hasta quedar erguido.',
      ],
    },
  },
  {
    slug: 'pistol-squat', name: 'Pistol Squat', muscle: 'quadriceps', also: ['glutes', 'hamstrings'], tracking: 'reps',
    steps: [
      'Stand on one leg and hold the other straight out in front of you.',
      'Lower slowly as deep as you can with your heel on the floor.',
      'Stand up on the same leg. Hold a post or sit to a box while you learn.',
    ],
    es: {
      name: 'Sentadilla a una pierna',
      steps: [
        'Apóyate en una pierna y mantén la otra estirada al frente.',
        'Baja despacio todo lo que puedas con el talón en el suelo.',
        'Sube con la misma pierna. Agárrate a un poste o usa un cajón mientras aprendes.',
      ],
    },
  },
  {
    slug: 'jump-squat', name: 'Jump Squat', muscle: 'quadriceps', also: ['glutes', 'calves'], category: 'plyometrics', tracking: 'reps',
    steps: [
      'Squat to about half depth with your arms back.',
      'Jump as high as you can and swing your arms up.',
      'Land softly with bent knees and settle before the next jump.',
    ],
    es: {
      name: 'Sentadilla con salto',
      steps: [
        'Baja a media sentadilla con los brazos atrás.',
        'Salta lo más alto que puedas llevando los brazos arriba.',
        'Cae suave con las rodillas flexionadas y estabilízate antes del siguiente salto.',
      ],
    },
  },
  {
    slug: 'reverse-lunge', name: 'Reverse Lunge', muscle: 'quadriceps', also: ['glutes', 'hamstrings'], tracking: 'reps',
    steps: [
      'Stand tall with your feet hip width apart.',
      'Step back with one foot and lower that knee until it almost touches the floor.',
      'Push through the front heel to stand up, then change legs.',
    ],
    es: {
      name: 'Zancada inversa',
      steps: [
        'Ponte erguido con los pies a la anchura de la cadera.',
        'Da un paso atrás y baja esa rodilla hasta casi tocar el suelo.',
        'Empuja con el talón de delante para subir y cambia de pierna.',
      ],
    },
  },
  {
    slug: 'bodyweight-lunge', name: 'Bodyweight Lunge', muscle: 'quadriceps', also: ['glutes', 'hamstrings'], tracking: 'reps',
    steps: [
      'Stand tall and take a long step forward.',
      'Lower until both knees are bent at about 90 degrees, with your torso upright.',
      'Push off the front foot to step back and change legs.',
    ],
    es: {
      name: 'Zancada sin peso',
      steps: [
        'Ponte erguido y da un paso largo adelante.',
        'Baja hasta flexionar las dos rodillas a unos 90 grados, con el torso vertical.',
        'Empuja con el pie de delante para volver y cambia de pierna.',
      ],
    },
  },
  {
    slug: 'jumping-lunge', name: 'Jumping Lunge', muscle: 'quadriceps', also: ['glutes', 'calves'], category: 'plyometrics', tracking: 'reps',
    steps: [
      'Start at the bottom of a lunge with your torso upright.',
      'Jump up and switch your legs in the air.',
      'Land softly in the next lunge. Stop when your landings get heavy.',
    ],
    es: {
      name: 'Zancada con salto',
      steps: [
        'Empieza abajo en una zancada con el torso vertical.',
        'Salta y cambia las piernas en el aire.',
        'Cae suave en la siguiente zancada. Para cuando las caídas se vuelvan pesadas.',
      ],
    },
  },
  {
    slug: 'lateral-lunge', name: 'Lateral Lunge', muscle: 'adductors', also: ['quadriceps', 'glutes'], tracking: 'reps',
    steps: [
      'Take a wide step to one side with both feet pointing forward.',
      'Sit back over that leg while the other stays straight.',
      'Push back to the middle and change sides.',
    ],
    es: {
      name: 'Zancada lateral',
      steps: [
        'Da un paso amplio hacia un lado con los dos pies mirando al frente.',
        'Siéntate sobre esa pierna con la otra estirada.',
        'Empuja para volver al centro y cambia de lado.',
      ],
    },
  },
  {
    slug: 'cossack-squat', name: 'Cossack Squat', muscle: 'adductors', also: ['quadriceps', 'glutes'], tracking: 'reps',
    steps: [
      'Stand with your feet very wide.',
      'Shift your weight to one side and squat deep, letting the toes of the straight leg point up.',
      'Move across to the other side without standing all the way up.',
    ],
    es: {
      name: 'Sentadilla cosaca',
      steps: [
        'Ponte con los pies muy separados.',
        'Lleva el peso a un lado y baja profundo, con la punta del pie de la pierna recta hacia arriba.',
        'Pasa al otro lado sin ponerte de pie del todo.',
      ],
    },
  },
  {
    slug: 'bodyweight-step-up', name: 'Bodyweight Step-Up', muscle: 'quadriceps', also: ['glutes'], tracking: 'reps',
    steps: [
      'Stand in front of a stable box or step.',
      'Put your whole foot on it and stand up using that leg.',
      'Step down slowly and finish the reps before you change legs.',
    ],
    es: {
      name: 'Subida al cajón sin peso',
      steps: [
        'Ponte frente a un cajón o escalón estable.',
        'Apoya el pie entero y sube con esa pierna.',
        'Baja despacio y termina las repeticiones antes de cambiar.',
      ],
    },
  },
  {
    slug: 'wall-sit', name: 'Wall Sit', muscle: 'quadriceps', also: ['glutes'], tracking: 'time',
    steps: [
      'Lean your back on a wall and slide down until your thighs are parallel with the floor.',
      'Keep your shins vertical and your hands off your legs.',
      'Hold and breathe normally.',
    ],
    es: {
      name: 'Sentadilla isométrica en pared',
      steps: [
        'Apoya la espalda en una pared y baja hasta que los muslos queden paralelos al suelo.',
        'Mantén las espinillas verticales y no apoyes las manos en las piernas.',
        'Aguanta y respira con normalidad.',
      ],
    },
  },
  {
    slug: 'glute-bridge', name: 'Glute Bridge', muscle: 'glutes', also: ['hamstrings'], tracking: 'reps',
    steps: [
      'Lie on your back with your knees bent and your feet close to your hips.',
      'Push through your heels and lift your hips until your body is straight from shoulders to knees.',
      'Squeeze your glutes for a second and lower slowly.',
    ],
    es: {
      name: 'Puente de glúteos',
      steps: [
        'Túmbate boca arriba con las rodillas flexionadas y los pies cerca de la cadera.',
        'Empuja con los talones y sube la cadera hasta quedar recto de hombros a rodillas.',
        'Aprieta los glúteos un segundo y baja despacio.',
      ],
    },
  },
  {
    slug: 'single-leg-glute-bridge', name: 'Single-Leg Glute Bridge', muscle: 'glutes', also: ['hamstrings'], tracking: 'reps',
    steps: [
      'Lie on your back with one foot on the floor and the other leg lifted.',
      'Push through the heel and raise your hips without letting them tilt.',
      'Lower slowly and finish one side before the other.',
    ],
    es: {
      name: 'Puente de glúteos a una pierna',
      steps: [
        'Túmbate boca arriba con un pie en el suelo y la otra pierna levantada.',
        'Empuja con el talón y sube la cadera sin que se incline.',
        'Baja despacio y termina un lado antes del otro.',
      ],
    },
  },
  {
    slug: 'donkey-kick', name: 'Donkey Kick', muscle: 'glutes', also: ['hamstrings'], tracking: 'reps',
    steps: [
      'Get on your hands and knees with your stomach tight.',
      'Lift one bent leg back until your thigh is level with your torso.',
      'Lower it without touching the floor and keep your lower back still.',
    ],
    es: {
      name: 'Patada de glúteo en el suelo',
      steps: [
        'Ponte a cuatro patas con el abdomen apretado.',
        'Sube una pierna flexionada hacia atrás hasta alinear el muslo con el torso.',
        'Bájala sin tocar el suelo y sin mover la zona lumbar.',
      ],
    },
  },
  {
    slug: 'clamshell', name: 'Clamshell', muscle: 'abductors', also: ['glutes'], tracking: 'reps',
    steps: [
      'Lie on your side with your knees bent and your feet together.',
      'Open your top knee while your feet stay touching.',
      'Close slowly and don’t let your hips roll back.',
    ],
    es: {
      name: 'Almeja',
      steps: [
        'Túmbate de lado con las rodillas flexionadas y los pies juntos.',
        'Abre la rodilla de arriba sin separar los pies.',
        'Cierra despacio y no dejes que la cadera gire hacia atrás.',
      ],
    },
  },
  {
    slug: 'bodyweight-calf-raise', name: 'Bodyweight Calf Raise', muscle: 'calves', tracking: 'reps',
    steps: [
      'Stand with the balls of your feet on a step and hold on to something for balance.',
      'Lower your heels below the step.',
      'Rise onto your toes and pause at the top.',
    ],
    es: {
      name: 'Elevación de talones sin peso',
      steps: [
        'Apoya la parte delantera de los pies en un escalón y agárrate a algo para el equilibrio.',
        'Baja los talones por debajo del escalón.',
        'Sube de puntillas y haz una pausa arriba.',
      ],
    },
  },
  {
    slug: 'single-leg-calf-raise', name: 'Single-Leg Calf Raise', muscle: 'calves', tracking: 'reps',
    steps: [
      'Stand on one foot on the edge of a step, holding a wall or rail.',
      'Lower your heel slowly, then push up as high as you can.',
      'Do the same number of reps on both legs.',
    ],
    es: {
      name: 'Elevación de talón a una pierna',
      steps: [
        'Apoya un pie en el borde de un escalón, agarrado a una pared o barandilla.',
        'Baja el talón despacio y sube todo lo que puedas.',
        'Haz las mismas repeticiones con las dos piernas.',
      ],
    },
  },
  {
    slug: 'tibialis-raise', name: 'Tibialis Raise', muscle: 'calves', tracking: 'reps',
    steps: [
      'Lean your back on a wall with your heels about 30 cm in front of it.',
      'Lift your toes towards your shins as high as you can with straight legs.',
      'Lower them slowly.',
    ],
    es: {
      name: 'Elevación de tibiales',
      steps: [
        'Apoya la espalda en una pared con los talones a unos 30 cm de ella.',
        'Sube las puntas de los pies hacia las espinillas todo lo que puedas, con las piernas rectas.',
        'Bájalas despacio.',
      ],
    },
  },
  {
    slug: 'nordic-curl', name: 'Nordic Hamstring Curl', muscle: 'hamstrings', also: ['glutes'], tracking: 'reps',
    steps: [
      'Kneel on a pad with your ankles held down firmly.',
      'Lean forward as slowly as you can with your body straight from knees to head.',
      'Catch yourself with your hands and push lightly to come back up. Start with few reps.',
    ],
    es: {
      name: 'Curl nórdico',
      steps: [
        'Arrodíllate sobre una almohadilla con los tobillos bien sujetos.',
        'Inclínate hacia delante lo más despacio posible, recto de las rodillas a la cabeza.',
        'Frénate con las manos y empuja un poco para volver. Empieza con pocas repeticiones.',
      ],
    },
  },
  {
    slug: 'back-extension', name: 'Back Extension', muscle: 'lower-back', also: ['glutes', 'hamstrings'], tracking: 'reps',
    steps: [
      'Set the pad just below your hip bones and lock your feet.',
      'Lower your torso with a flat back until you feel your hamstrings stretch.',
      'Rise until your body is straight and no further.',
    ],
    es: {
      name: 'Extensión lumbar en banco',
      steps: [
        'Ajusta la almohadilla justo debajo de los huesos de la cadera y sujeta los pies.',
        'Baja el torso con la espalda recta hasta notar el estiramiento en los isquios.',
        'Sube hasta que el cuerpo quede recto, no más.',
      ],
    },
  },
  {
    slug: 'superman', name: 'Superman', muscle: 'lower-back', also: ['glutes'], tracking: 'reps',
    steps: [
      'Lie face down with your arms stretched out in front of you.',
      'Lift your arms, chest and legs a little off the floor at the same time.',
      'Hold for two seconds with your eyes on the floor, then relax.',
    ],
    es: {
      name: 'Superman en el suelo',
      steps: [
        'Túmbate boca abajo con los brazos estirados al frente.',
        'Levanta a la vez los brazos, el pecho y las piernas un poco del suelo.',
        'Aguanta dos segundos mirando al suelo y relaja.',
      ],
    },
  },
  {
    slug: 'bird-dog', name: 'Bird Dog', muscle: 'lower-back', also: ['abdominals', 'glutes'], tracking: 'reps',
    steps: [
      'Get on your hands and knees with a flat back.',
      'Reach one arm forward and the opposite leg back until both are level with your torso.',
      'Hold for two seconds without tilting your hips, then change sides.',
    ],
    es: {
      name: 'Perro de muestra',
      steps: [
        'Ponte a cuatro patas con la espalda recta.',
        'Estira un brazo al frente y la pierna contraria atrás hasta la altura del torso.',
        'Aguanta dos segundos sin inclinar la cadera y cambia de lado.',
      ],
    },
  },
  {
    slug: 'plank', name: 'Plank', muscle: 'abdominals', also: ['lower-back', 'shoulders'], tracking: 'time',
    steps: [
      'Rest on your forearms and toes with your elbows under your shoulders.',
      'Squeeze your stomach and glutes so your body makes one straight line.',
      'Breathe steadily, and stop when your hips start to drop.',
    ],
    es: {
      name: 'Plancha',
      steps: [
        'Apóyate en los antebrazos y las puntas de los pies, con los codos bajo los hombros.',
        'Aprieta abdomen y glúteos para formar una línea recta.',
        'Respira con calma y para cuando la cadera empiece a caer.',
      ],
    },
  },
  {
    slug: 'side-plank', name: 'Side Plank', muscle: 'abdominals', also: ['abductors', 'shoulders'], tracking: 'time',
    steps: [
      'Lie on your side with your elbow under your shoulder and your feet stacked.',
      'Lift your hips until your body is straight.',
      'Hold, then do the other side. Bend your lower knee to make it easier.',
    ],
    es: {
      name: 'Plancha lateral',
      steps: [
        'Túmbate de lado con el codo bajo el hombro y un pie sobre el otro.',
        'Sube la cadera hasta que el cuerpo quede recto.',
        'Aguanta y haz el otro lado. Apoya la rodilla de abajo para hacerlo más fácil.',
      ],
    },
  },
  {
    slug: 'copenhagen-plank', name: 'Copenhagen Plank', muscle: 'adductors', also: ['abdominals'], tracking: 'time',
    steps: [
      'Lie on your side with your top leg resting on a bench and your elbow under your shoulder.',
      'Lift your hips by pressing the top leg into the bench.',
      'Hold with a straight body. Start with your knee on the bench instead of your foot.',
    ],
    es: {
      name: 'Plancha Copenhague',
      steps: [
        'Túmbate de lado con la pierna de arriba en un banco y el codo bajo el hombro.',
        'Sube la cadera apretando la pierna de arriba contra el banco.',
        'Aguanta con el cuerpo recto. Empieza con la rodilla en el banco en lugar del pie.',
      ],
    },
  },
  {
    slug: 'hollow-hold', name: 'Hollow Hold', muscle: 'abdominals', tracking: 'time',
    steps: [
      'Lie on your back and press your lower back into the floor.',
      'Lift your shoulders and straight legs a little, with your arms overhead.',
      'Hold without letting your lower back lift. Raise your legs higher if it does.',
    ],
    es: {
      name: 'Hollow hold en el suelo',
      steps: [
        'Túmbate boca arriba y pega la zona lumbar al suelo.',
        'Levanta un poco los hombros y las piernas rectas, con los brazos por encima de la cabeza.',
        'Aguanta sin despegar la zona lumbar. Si se despega, sube más las piernas.',
      ],
    },
  },
  {
    slug: 'dead-bug', name: 'Dead Bug', muscle: 'abdominals', tracking: 'reps',
    steps: [
      'Lie on your back with your arms up and your knees bent over your hips.',
      'Press your lower back into the floor and slowly lower one arm and the opposite leg.',
      'Come back to the middle and change sides, breathing out as you reach.',
    ],
    es: {
      name: 'Dead bug en el suelo',
      steps: [
        'Túmbate boca arriba con los brazos arriba y las rodillas flexionadas sobre la cadera.',
        'Pega la zona lumbar al suelo y baja despacio un brazo y la pierna contraria.',
        'Vuelve al centro y cambia de lado, soltando el aire al estirar.',
      ],
    },
  },
  {
    slug: 'crunch', name: 'Crunch', muscle: 'abdominals', tracking: 'reps',
    steps: [
      'Lie on your back with your knees bent and your fingertips beside your head.',
      'Curl your shoulder blades off the floor and breathe out.',
      'Lower slowly and don’t pull on your neck.',
    ],
    es: {
      name: 'Crunch abdominal',
      steps: [
        'Túmbate boca arriba con las rodillas flexionadas y los dedos junto a la cabeza.',
        'Despega las escápulas del suelo soltando el aire.',
        'Baja despacio y no tires del cuello.',
      ],
    },
  },
  {
    slug: 'bicycle-crunch', name: 'Bicycle Crunch', muscle: 'abdominals', tracking: 'reps',
    steps: [
      'Lie on your back with your shoulders and feet off the floor.',
      'Bring one knee in and turn the opposite shoulder towards it while the other leg straightens.',
      'Change sides at a steady pace.',
    ],
    es: {
      name: 'Crunch bicicleta',
      steps: [
        'Túmbate boca arriba con los hombros y los pies despegados del suelo.',
        'Acerca una rodilla y gira el hombro contrario hacia ella mientras estiras la otra pierna.',
        'Cambia de lado a un ritmo constante.',
      ],
    },
  },
  {
    slug: 'reverse-crunch', name: 'Reverse Crunch', muscle: 'abdominals', tracking: 'reps',
    steps: [
      'Lie on your back with your knees bent over your hips and your hands on the floor.',
      'Curl your hips off the floor towards your chest.',
      'Lower them slowly without swinging your legs.',
    ],
    es: {
      name: 'Crunch inverso',
      steps: [
        'Túmbate boca arriba con las rodillas flexionadas sobre la cadera y las manos en el suelo.',
        'Despega la cadera del suelo y llévala hacia el pecho.',
        'Bájala despacio sin balancear las piernas.',
      ],
    },
  },
  {
    slug: 'sit-up', name: 'Sit-Up', muscle: 'abdominals', tracking: 'reps',
    steps: [
      'Lie on your back with your knees bent and your feet flat.',
      'Cross your arms on your chest and curl up until you are sitting.',
      'Roll down slowly, one part of your back at a time.',
    ],
    es: {
      name: 'Abdominales completos',
      steps: [
        'Túmbate boca arriba con las rodillas flexionadas y los pies apoyados.',
        'Cruza los brazos en el pecho y sube hasta quedar sentado.',
        'Baja despacio, apoyando la espalda poco a poco.',
      ],
    },
  },
  {
    slug: 'decline-sit-up', name: 'Decline Sit-Up', muscle: 'abdominals', tracking: 'reps',
    steps: [
      'Hook your feet on a decline bench and lie back.',
      'Curl up without pulling your head forward.',
      'Lower slowly until your lower back touches the pad.',
    ],
    es: {
      name: 'Abdominales en banco declinado',
      steps: [
        'Engancha los pies en un banco declinado y túmbate.',
        'Sube sin tirar de la cabeza.',
        'Baja despacio hasta que la zona lumbar toque el banco.',
      ],
    },
  },
  {
    slug: 'v-up', name: 'V-Up', muscle: 'abdominals', tracking: 'reps',
    steps: [
      'Lie flat with your arms overhead and your legs straight.',
      'Lift your arms and legs together and reach for your feet.',
      'Lower both slowly. Bend your knees to make it easier.',
    ],
    es: {
      name: 'Abdominales en V',
      steps: [
        'Túmbate con los brazos por encima de la cabeza y las piernas rectas.',
        'Sube a la vez brazos y piernas e intenta tocar los pies.',
        'Baja todo despacio. Flexiona las rodillas para hacerlo más fácil.',
      ],
    },
  },
  {
    slug: 'flutter-kick', name: 'Flutter Kick', muscle: 'abdominals', also: ['quadriceps'], tracking: 'time',
    steps: [
      'Lie on your back with your hands under your hips and your legs just off the floor.',
      'Move your straight legs up and down in small, quick kicks.',
      'Keep your lower back pressed down the whole time.',
    ],
    es: {
      name: 'Patadas de aleteo',
      steps: [
        'Túmbate boca arriba con las manos bajo la cadera y las piernas apenas despegadas del suelo.',
        'Mueve las piernas rectas arriba y abajo con patadas cortas y rápidas.',
        'Mantén la zona lumbar pegada al suelo todo el tiempo.',
      ],
    },
  },
  {
    slug: 'lying-leg-raise', name: 'Lying Leg Raise', muscle: 'abdominals', tracking: 'reps',
    steps: [
      'Lie on your back with your legs straight and your hands beside your hips.',
      'Raise your legs until they point at the ceiling.',
      'Lower them as far as you can without your lower back leaving the floor.',
    ],
    es: {
      name: 'Elevación de piernas tumbado',
      steps: [
        'Túmbate boca arriba con las piernas rectas y las manos junto a la cadera.',
        'Sube las piernas hasta que apunten al techo.',
        'Bájalas todo lo que puedas sin despegar la zona lumbar.',
      ],
    },
  },
  {
    slug: 'hanging-leg-raise', name: 'Hanging Leg Raise', muscle: 'abdominals', also: ['forearms'], tracking: 'reps',
    steps: [
      'Hang from a bar with straight arms and your legs together.',
      'Raise your legs to hip height or higher by curling your pelvis up.',
      'Lower them slowly so you don’t start to swing.',
    ],
    es: {
      name: 'Elevación de piernas colgado',
      steps: [
        'Cuélgate de una barra con los brazos estirados y las piernas juntas.',
        'Sube las piernas a la altura de la cadera o más, enrollando la pelvis.',
        'Bájalas despacio para no empezar a balancearte.',
      ],
    },
  },
  {
    slug: 'hanging-knee-raise', name: 'Hanging Knee Raise', muscle: 'abdominals', also: ['forearms'], tracking: 'reps',
    steps: [
      'Hang from a bar or rest your forearms on the pads of a raise station.',
      'Pull your knees up towards your chest and round your lower back at the top.',
      'Lower them slowly.',
    ],
    es: {
      name: 'Elevación de rodillas colgado',
      steps: [
        'Cuélgate de una barra o apoya los antebrazos en la silla romana.',
        'Lleva las rodillas hacia el pecho y redondea la zona lumbar arriba.',
        'Bájalas despacio.',
      ],
    },
  },
  {
    slug: 'toes-to-bar', name: 'Toes-to-Bar', muscle: 'abdominals', also: ['lats', 'forearms'], tracking: 'reps',
    steps: [
      'Hang from a bar and pull your shoulder blades down.',
      'Lift your feet all the way up until they touch the bar.',
      'Lower with control and keep the swing small.',
    ],
    es: {
      name: 'Pies a la barra',
      steps: [
        'Cuélgate de una barra y baja las escápulas.',
        'Sube los pies hasta tocar la barra.',
        'Baja con control y evita balancearte.',
      ],
    },
  },
  {
    slug: 'russian-twist', name: 'Russian Twist', muscle: 'abdominals', tracking: 'reps',
    steps: [
      'Sit with your knees bent and lean back with a long spine.',
      'Turn your shoulders from side to side and touch the floor beside your hip.',
      'Lift your feet or hold a weight to make it harder.',
    ],
    es: {
      name: 'Giro ruso',
      steps: [
        'Siéntate con las rodillas flexionadas e inclínate hacia atrás con la espalda larga.',
        'Gira los hombros de lado a lado y toca el suelo junto a la cadera.',
        'Levanta los pies o sujeta un peso para hacerlo más difícil.',
      ],
    },
  },
  {
    slug: 'mountain-climber', name: 'Mountain Climber', muscle: 'abdominals', also: ['shoulders', 'quadriceps'], tracking: 'time',
    steps: [
      'Start in a push-up position with your hands under your shoulders.',
      'Drive one knee towards your chest, then switch legs quickly.',
      'Keep your hips low and your back flat.',
    ],
    es: {
      name: 'Escaladores',
      steps: [
        'Empieza en posición de flexión con las manos bajo los hombros.',
        'Lleva una rodilla hacia el pecho y cambia de pierna rápido.',
        'Mantén la cadera baja y la espalda recta.',
      ],
    },
  },
  {
    slug: 'l-sit', name: 'L-Sit', muscle: 'abdominals', also: ['triceps', 'quadriceps'], tracking: 'time',
    steps: [
      'Support yourself on bars or blocks with straight arms and your shoulders pushed down.',
      'Lift your straight legs until they are level with your hips.',
      'Hold. Start with bent knees and straighten them over time.',
    ],
    es: {
      name: 'L-sit en paralelas',
      steps: [
        'Sostente en barras o bloques con los brazos rectos y los hombros hacia abajo.',
        'Sube las piernas rectas hasta la altura de la cadera.',
        'Aguanta. Empieza con las rodillas flexionadas y estíralas con el tiempo.',
      ],
    },
  },
  {
    slug: 'burpee', name: 'Burpee', muscle: 'quadriceps', also: ['chest', 'shoulders', 'abdominals'], category: 'plyometrics', tracking: 'reps',
    steps: [
      'Squat down, put your hands on the floor and jump or step your feet back.',
      'Lower your chest to the floor and push up.',
      'Bring your feet back to your hands and jump with your arms overhead.',
    ],
    es: {
      name: 'Burpees',
      steps: [
        'Agáchate, apoya las manos en el suelo y lleva los pies atrás con un salto o paso a paso.',
        'Baja el pecho al suelo y empuja.',
        'Vuelve con los pies a las manos y salta con los brazos arriba.',
      ],
    },
  },
  {
    slug: 'bear-crawl', name: 'Bear Crawl', muscle: 'abdominals', also: ['shoulders', 'quadriceps'], tracking: 'time',
    steps: [
      'Get on your hands and toes with your knees just above the floor.',
      'Move the opposite hand and foot forward together in small steps.',
      'Keep your back flat and your hips low.',
    ],
    es: {
      name: 'Caminata del oso',
      steps: [
        'Apóyate en las manos y las puntas de los pies, con las rodillas apenas despegadas del suelo.',
        'Avanza a la vez la mano y el pie contrarios con pasos cortos.',
        'Mantén la espalda recta y la cadera baja.',
      ],
    },
  },
  {
    slug: 'jumping-jack', name: 'Jumping Jack', muscle: 'calves', also: ['shoulders', 'abductors'], category: 'plyometrics', tracking: 'time',
    steps: [
      'Stand with your feet together and your arms at your sides.',
      'Jump your feet apart while your arms go overhead.',
      'Jump back and keep a light, even rhythm.',
    ],
    es: {
      name: 'Saltos de tijera',
      steps: [
        'Ponte con los pies juntos y los brazos a los lados.',
        'Salta separando los pies mientras subes los brazos.',
        'Vuelve con otro salto y mantén un ritmo ligero y constante.',
      ],
    },
  },
  {
    slug: 'high-knees', name: 'High Knees', muscle: 'quadriceps', also: ['calves', 'abdominals'], category: 'plyometrics', tracking: 'time',
    steps: [
      'Run on the spot and lift each knee to hip height.',
      'Land on the balls of your feet and pump your arms.',
      'Stay tall instead of leaning back.',
    ],
    es: {
      name: 'Rodillas arriba',
      steps: [
        'Corre en el sitio y sube cada rodilla a la altura de la cadera.',
        'Apoya la parte delantera del pie y mueve los brazos.',
        'Mantente erguido, sin echarte atrás.',
      ],
    },
  },
])
