/**
 * Copy for the patient pages behind the NeuroChiro TV QR codes (/tv/recipes, /tv/stretch, /tv/kids, /tv/tips, /tv/questions).
 * General information only. Every claim here comes from the named source.
 */

export type RecipeMeta = { label: string; value: string }
export type Recipe = {
  slug: string
  name: string
  blurb: string
  /** Week of January it is the recipe of the week on the TV loop (1 to 5). */
  week: number
  meta: RecipeMeta[]
  photo: string
  /** What makes this version lighter, in plain words. */
  lighter: string[]
  ingredients: { amount: string; item: string }[]
  steps: string[]
  notes: string[]
  tip: string
  serve: string
  storage: string
}

export const RECIPES: Recipe[] = [
  {
    "slug": "soup",
    "name": "Smoky Black Eyed Pea Soup",
    "blurb": "A Southern New Year pot of black eyed peas simmered with smoked turkey, collards, garlic, and a splash of vinegar. Hearty, smoky, and full of flavor.",
    "week": 1,
    "meta": [
      {
        "label": "Prep",
        "value": "15 min"
      },
      {
        "label": "Cook",
        "value": "60 min"
      },
      {
        "label": "Serves",
        "value": "8"
      }
    ],
    "photo": "/tv/recipes/soup.jpg",
    "lighter": [
      "A smoked turkey wing brings the smoky flavor, in place of a fatty ham hock.",
      "Low sodium broth, with vinegar and spice doing the flavor work.",
      "Just 1 tablespoon of olive oil. The collards cook right in the pot."
    ],
    "ingredients": [
      {
        "amount": "1 lb (450 g)",
        "item": "dried black eyed peas, soaked"
      },
      {
        "amount": "1 tbsp",
        "item": "olive oil"
      },
      {
        "amount": "1",
        "item": "onion, diced"
      },
      {
        "amount": "3 stalks",
        "item": "celery, diced"
      },
      {
        "amount": "5",
        "item": "garlic cloves, minced"
      },
      {
        "amount": "1 (about 1 lb)",
        "item": "smoked turkey wing"
      },
      {
        "amount": "8 cups (1.9 L)",
        "item": "low sodium chicken broth"
      },
      {
        "amount": "1 tsp",
        "item": "smoked paprika"
      },
      {
        "amount": "1/2 tsp",
        "item": "red pepper flakes"
      },
      {
        "amount": "1 bunch",
        "item": "collard greens, chopped"
      },
      {
        "amount": "2 tbsp",
        "item": "apple cider vinegar"
      },
      {
        "amount": "1 tsp",
        "item": "kosher salt"
      }
    ],
    "steps": [
      "Cook the onion and celery in the oil 6 minutes. Add the garlic and spices.",
      "Add the turkey, drained peas, and broth. Simmer 45 minutes until tender.",
      "Add the collards and cook 10 minutes.",
      "Shred the turkey and return it. Stir in the vinegar and salt."
    ],
    "notes": [
      "Hot liquid warning. Add the collards in batches, to avoid splashing."
    ],
    "tip": "(1) Serve with hot sauce and cornbread. (2) Taste a pea for tenderness before adding the greens. (3) Keep the simmer gentle. (4) Add the vinegar at the end.",
    "serve": "Cornbread, rice, and hot sauce. A small green salad.",
    "storage": "Keeps in a covered container in the fridge for up to 5 days. Freezes well for 3 months. Reheat until steaming hot."
  },
  {
    "slug": "chili",
    "name": "Lean Smoky Turkey Chili",
    "blurb": "A thick, smoky weeknight chili with lean ground turkey, two kinds of beans, and plenty of chili powder, cumin, and smoked paprika. Big flavor with less fat.",
    "week": 2,
    "meta": [
      {
        "label": "Prep",
        "value": "15 min"
      },
      {
        "label": "Cook",
        "value": "45 min"
      },
      {
        "label": "Serves",
        "value": "8"
      }
    ],
    "photo": "/tv/recipes/chili.jpg",
    "lighter": [
      "Lean ground turkey in place of fattier ground meat.",
      "Two kinds of beans make it thick, hearty and filling.",
      "Smoked paprika, chili powder, cumin and a splash of vinegar for big flavor."
    ],
    "ingredients": [
      {
        "amount": "2 tbsp",
        "item": "olive oil"
      },
      {
        "amount": "1 large",
        "item": "onion, diced"
      },
      {
        "amount": "1",
        "item": "bell pepper, diced"
      },
      {
        "amount": "5",
        "item": "garlic cloves, minced"
      },
      {
        "amount": "2 lbs (900 g)",
        "item": "lean ground turkey"
      },
      {
        "amount": "3 tbsp",
        "item": "chili powder"
      },
      {
        "amount": "2 tsp",
        "item": "ground cumin"
      },
      {
        "amount": "2 tsp",
        "item": "smoked paprika"
      },
      {
        "amount": "1 tsp",
        "item": "dried oregano"
      },
      {
        "amount": "1 can (28 oz)",
        "item": "crushed tomatoes"
      },
      {
        "amount": "2 cups (480 ml)",
        "item": "low sodium chicken broth"
      },
      {
        "amount": "1 can (15 oz)",
        "item": "black beans, drained"
      },
      {
        "amount": "1 can (15 oz)",
        "item": "kidney beans, drained"
      },
      {
        "amount": "1 tbsp",
        "item": "apple cider vinegar"
      },
      {
        "amount": "1 1/2 tsp",
        "item": "kosher salt"
      }
    ],
    "steps": [
      "Cook the onion and pepper in the oil 6 minutes. Add the garlic.",
      "Brown the turkey 8 minutes, breaking it up.",
      "Stir in the spices for 1 minute.",
      "Add the tomatoes, broth, and beans. Simmer 30 minutes.",
      "Stir in the vinegar and salt."
    ],
    "notes": [
      "Turkey safety. Ground turkey is safe at 165 degrees F. Wash your hands, and the spoon, after touching it raw.",
      "Hot splatter warning. Chili bubbles and spits, so keep your face back, and use a long spoon."
    ],
    "tip": "(1) Break the turkey into small bits as it browns. (2) Toast the spices for 1 minute, to wake up the flavor. (3) Simmer uncovered to thicken. (4) Add the vinegar at the end.",
    "serve": "Cornbread, rice, or baked potatoes. Shredded cheese, sour cream, and scallions.",
    "storage": "Keeps in a covered container in the fridge for up to 5 days. Freezes well for 3 months. Reheat until steaming hot, to 165 degrees F."
  },
  {
    "slug": "catfish",
    "name": "Baked Catfish with Cajun Cornmeal Crust",
    "blurb": "Catfish fillets coated in seasoned cornmeal and baked on a hot sheet pan until crisp and flaky. All the crunch of the fish fry with a lot less oil.",
    "week": 3,
    "meta": [
      {
        "label": "Prep",
        "value": "15 min"
      },
      {
        "label": "Bake",
        "value": "18 min"
      },
      {
        "label": "Serves",
        "value": "4"
      }
    ],
    "photo": "/tv/recipes/catfish.jpg",
    "lighter": [
      "Baked on a hot sheet pan at 450 degrees F, not deep fried.",
      "A buttermilk dip and Cajun cornmeal crust keep all the crunch.",
      "Same fish fry flavor with a lot less oil. Finish with fresh lemon."
    ],
    "ingredients": [
      {
        "amount": "4 fillets (6 oz each)",
        "item": "catfish"
      },
      {
        "amount": "1/2 cup (120 ml)",
        "item": "buttermilk"
      },
      {
        "amount": "1 cup (140 g)",
        "item": "yellow cornmeal"
      },
      {
        "amount": "2 tsp",
        "item": "Cajun seasoning"
      },
      {
        "amount": "1/2 tsp",
        "item": "kosher salt"
      },
      {
        "amount": "1/2 tsp",
        "item": "black pepper"
      },
      {
        "amount": "3 tbsp",
        "item": "olive oil"
      },
      {
        "amount": "1",
        "item": "lemon, cut in wedges"
      }
    ],
    "steps": [
      "Heat the oiled pan in the oven.",
      "Dip the fillets in the buttermilk, then the cornmeal mixed with the seasoning.",
      "Bake on the hot pan at 450 degrees F for 15 to 18 minutes, flipping once, until crisp and flaky.",
      "Serve with lemon."
    ],
    "notes": [
      "Allergy note. Contains fish and dairy (buttermilk). Check the Cajun seasoning for other allergens.",
      "Hot pan warning. The sheet pan and the oil are extremely hot, so use oven mitts, and keep children away."
    ],
    "tip": "(1) Preheat the pan, since a hot pan makes a crisp bottom. (2) Press the cornmeal on firmly. (3) Flip once, with a thin spatula. (4) Check the temperature in the thickest part.",
    "serve": "Coleslaw, collard greens, or black eyed peas. Lemon wedges and a spoon of tartar sauce.",
    "storage": "Best fresh. Keeps in the fridge for up to 2 days. Reheat at 400 degrees F for 5 minutes, to bring back the crunch."
  },
  {
    "slug": "chicken",
    "name": "Oven Fried Chicken with Buttermilk Crunch",
    "blurb": "Buttermilk marinated chicken with a crunchy, seasoned crust baked on a rack until golden. All the crunch of fried chicken with a lot less oil.",
    "week": 4,
    "meta": [
      {
        "label": "Prep",
        "value": "20 min"
      },
      {
        "label": "Marinate",
        "value": "4 hrs"
      },
      {
        "label": "Bake",
        "value": "45 min"
      },
      {
        "label": "Serves",
        "value": "6"
      }
    ],
    "photo": "/tv/recipes/chicken.jpg",
    "lighter": [
      "Baked on a rack in the oven instead of fried in oil.",
      "A buttermilk marinade keeps thighs and drumsticks juicy.",
      "Panko and crushed cornflakes give the crunch, with 3 tablespoons of oil for the whole pan."
    ],
    "ingredients": [
      {
        "amount": "3 lbs (1.4 kg)",
        "item": "bone in chicken thighs and drumsticks"
      },
      {
        "amount": "2 cups (480 ml)",
        "item": "buttermilk"
      },
      {
        "amount": "1 tbsp",
        "item": "hot sauce"
      },
      {
        "amount": "2 tsp",
        "item": "kosher salt"
      },
      {
        "amount": "1 1/2 cups (90 g)",
        "item": "panko breadcrumbs"
      },
      {
        "amount": "1 cup (30 g)",
        "item": "crushed cornflakes"
      },
      {
        "amount": "2 tsp",
        "item": "smoked paprika"
      },
      {
        "amount": "2 tsp",
        "item": "garlic powder"
      },
      {
        "amount": "1 tsp",
        "item": "onion powder"
      },
      {
        "amount": "1/2 tsp",
        "item": "cayenne"
      },
      {
        "amount": "1 tsp",
        "item": "black pepper"
      },
      {
        "amount": "3 tbsp",
        "item": "olive oil"
      }
    ],
    "steps": [
      "Marinate the chicken in buttermilk, hot sauce, and 1 tsp salt for 4 to 24 hours.",
      "Mix the panko, cornflakes, spices, remaining salt, and oil.",
      "Dredge the chicken, pressing the crumbs on.",
      "Bake on the rack at 425 degrees F for 40 to 45 minutes until 175 degrees F inside and deep golden."
    ],
    "notes": [
      "Chicken safety. Chicken is safe at 165 degrees F. Thighs and drumsticks taste best at 175 degrees F, so cook to that. Wash your hands, the board, and the bowls after touching raw chicken. Throw away the leftover buttermilk, and never reuse it.",
      "Allergy note. Contains dairy and wheat.",
      "Hot pan warning. Use oven mitts, since the pan and rack are very hot."
    ],
    "tip": "(1) Let extra buttermilk drip off before dredging. (2) Press the crumbs firmly onto the chicken. (3) Bake on a rack, so the bottom crisps. (4) Do not flip the chicken.",
    "serve": "Coleslaw, corn, or a green salad. Mashed potatoes or biscuits.",
    "storage": "Keeps in a covered container in the fridge for up to 4 days. Reheat at 400 degrees F on a rack for 12 minutes."
  },
  {
    "slug": "grits",
    "name": "Shrimp and Cauliflower Grits",
    "blurb": "Garlicky Cajun shrimp over creamy cauliflower and stone ground grits blended half and half. All the soul of shrimp and grits with a lighter, veggie rich base.",
    "week": 5,
    "meta": [
      {
        "label": "Prep",
        "value": "15 min"
      },
      {
        "label": "Cook",
        "value": "30 min"
      },
      {
        "label": "Serves",
        "value": "4"
      }
    ],
    "photo": "/tv/recipes/grits.jpg",
    "lighter": [
      "Half the creamy base is blended cauliflower, half stone ground grits.",
      "Shrimp are seared in just 1 tablespoon of olive oil.",
      "Cajun seasoning, garlic and lemon keep it big on flavor."
    ],
    "ingredients": [
      {
        "amount": "1/2 cup (85 g)",
        "item": "stone ground grits"
      },
      {
        "amount": "2 cups (480 ml)",
        "item": "water"
      },
      {
        "amount": "1 small head",
        "item": "cauliflower, cut in florets"
      },
      {
        "amount": "1/2 cup (120 ml)",
        "item": "milk"
      },
      {
        "amount": "3 tbsp",
        "item": "butter, divided"
      },
      {
        "amount": "1 lb (450 g)",
        "item": "large shrimp, peeled"
      },
      {
        "amount": "2 tsp",
        "item": "Cajun seasoning"
      },
      {
        "amount": "3",
        "item": "garlic cloves, minced"
      },
      {
        "amount": "1 tbsp",
        "item": "olive oil"
      },
      {
        "amount": "1",
        "item": "lemon, juiced"
      },
      {
        "amount": "2",
        "item": "scallions, sliced"
      },
      {
        "amount": "1/2 tsp",
        "item": "kosher salt"
      }
    ],
    "steps": [
      "Cook the grits in the water 20 minutes, stirring often.",
      "Steam the cauliflower 8 minutes and blend with the milk and 1 tbsp butter until smooth.",
      "Stir the cauliflower into the grits with the salt.",
      "Toss the shrimp with the Cajun seasoning. Sear in the oil 2 minutes per side.",
      "Add the garlic, remaining butter, and lemon and cook 1 minute.",
      "Serve over the grits with scallions."
    ],
    "notes": [
      "Allergy note. Contains shellfish (shrimp), dairy, and may contain other allergens in the Cajun seasoning. Do not serve it to anyone with a shellfish allergy.",
      "Shrimp safety. Cook the shrimp until pink and opaque, about 145 degrees F. Do not overcook them, since they turn rubbery.",
      "Hot blender warning. Vent the lid, and cover it with a towel, since hot cauliflower can burst out."
    ],
    "tip": "(1) Pat the shrimp dry for a good sear. (2) Do not overcook the shrimp. (3) Whisk the grits as you add the cauliflower. (4) Serve right away, since the shrimp are best fresh.",
    "serve": "A green salad or sauteed greens. Hot sauce and lemon wedges.",
    "storage": "Keeps in a covered container in the fridge for up to 2 days. Shrimp is best fresh, so reheat gently, and do not overcook."
  }
]

export type Stretch = { slug: string; name: string; steps: string[]; repeat: string }

export const STRETCHES: Stretch[] = [
  {
    "slug": "neck",
    "name": "Gentle neck stretch",
    "steps": [
      "Sit or stand tall. Tip your head forward and a little to the right.",
      "Rest your right hand lightly on your head. Let its weight guide you.",
      "You should feel an easy stretch along the back left of your neck."
    ],
    "repeat": "Then switch sides."
  },
  {
    "slug": "shoulder",
    "name": "Cross body shoulder stretch",
    "steps": [
      "Bring your left arm across your chest.",
      "Hold it with your right hand, above or below the elbow.",
      "Keep your shoulders relaxed and keep breathing."
    ],
    "repeat": "Then switch arms."
  },
  {
    "slug": "towel",
    "name": "Towel shoulder stretch",
    "steps": [
      "Hold a rolled up towel in both hands, one hand behind your back.",
      "Gently pull the towel upward with your top hand.",
      "Feel the stretch in the shoulder of your lower arm."
    ],
    "repeat": "Then switch hands."
  },
  {
    "slug": "calf",
    "name": "Wall calf stretch",
    "steps": [
      "Stand an arm's length from a wall, with your right foot behind your left.",
      "Bend your left knee forward. Keep your right knee straight, heel down.",
      "Keep your back straight and your hips forward."
    ],
    "repeat": "Then switch legs."
  },
  {
    "slug": "quad",
    "name": "Standing thigh stretch",
    "steps": [
      "Stand tall near a wall or chair for support.",
      "Hold one ankle and gently pull your heel up and back.",
      "Tighten your belly and keep your knees close together."
    ],
    "repeat": "Then switch legs."
  },
  {
    "slug": "hip",
    "name": "Standing hip and side stretch",
    "steps": [
      "Stand near a wall for support. Cross your left leg over your right.",
      "Reach your left arm overhead, toward your right side.",
      "Feel the stretch along your left hip. Switch sides."
    ],
    "repeat": "Then switch sides."
  }
]

export const STRETCH_RULES = [
  'Hold each stretch for about 30 seconds.',
  'Move into it slowly. Do not bounce.',
  'You should feel tension, never pain. Back off if anything hurts.',
  'Keep breathing. Do not hold your breath.',
  'If you have an injury or a medical condition, ask your doctor which stretches are right for you.',
]

export type SourceLink = { label: string; href: string }

export const STRETCH_SOURCES: SourceLink[] = [
  { label: 'Mayo Clinic: Stretching, focus on flexibility', href: 'https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/stretching/art-20047931' },
]

export const RECIPE_SOURCES: SourceLink[] = [
  { label: 'USDA: safe minimum internal temperature chart', href: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/safe-temperature-chart' },
]

export const KIDS_SIGNS = [
  'Missing a milestone for their age.',
  'Lost a skill they used to have.',
  'Trouble with how they move, play, learn or speak.',
  'A worry you cannot shake. You know your child best.',
]

export const KIDS_HABITS = [
  { label: 'Sleep', text: 'Ages 6 to 12 need 9 to 12 hours a night. Teens (13 to 17) need 8 to 10.' },
  { label: 'Move', text: 'Ages 6 to 17: 60 minutes or more of activity every day.' },
  { label: 'Backpack', text: 'A loaded backpack should weigh no more than 15% of body weight, worn on both shoulders.' },
  { label: 'Screens', text: 'Make a family media plan together, with screen free times and places, like meals and bedtime.' },
]

export const KIDS_NERVOUS = [
  { label: 'It coordinates your child', text: 'The nervous system guides brain growth and development, movement, balance and coordination, learning and memory, sleep, and how the body responds to stress (NICHD). The brain is built over time, starting before birth, and that early architecture shapes later learning and behavior (Harvard Center on the Developing Child).' },
  { label: 'Our doctors\' view', text: 'A nervous system free of interference can coordinate the body better. Interference can build up quietly as kids grow, fall, sit, carry and play.' },
  { label: 'Our focus', text: 'Chiropractic care focuses on reducing that interference. That is why nervous system chiropractors check kids: to look at how your child moves and develops, and to care for the nervous system that coordinates it.' },
]

export const KIDS_RESEARCH = [
  { label: 'The science of the connection', text: 'Dr. Heidi Haavik\'s research group proposes that spinal joint dysfunction changes the sensory information the brain receives, and that a chiropractic adjustment changes how the brain processes it. Their 2021 review summarizes that model. In one brain study of 19 adults, an adjustment of dysfunctional spinal joints lowered activity in the prefrontal cortex, a brain area involved in sensorimotor integration, and a control did not.' },
  { label: 'Safety in children', text: 'Reviews of the research on infants and children find serious adverse events are rare. One study of 5,242 visits by children under 3 found that seven parents reported a reaction, six of them increased crying, and none were serious. A survey of chiropractors and parents found only minor reactions.' },
  { label: 'What good pediatric care looks like', text: 'The best practice guidelines for chiropractic care of children call for a thorough history and exam first, parent consent, force that is gentler and lighter to suit a child\'s size, and referral to a medical provider whenever red flags show up.' },
  { label: 'Keep in mind', text: 'This is our doctors\' view alongside the research, and the research on benefits for children is still early. A 2019 systematic review rated the evidence for specific conditions in children as very low quality. Chiropractic care is not a substitute for your child\'s pediatrician, checkups or vaccines, and we do not claim it fixes any condition.' },
]

export const KIDS_SOURCES: SourceLink[] = [
  { label: 'NICHD: What does the nervous system do?', href: 'https://www.nichd.nih.gov/health/topics/neuro/conditioninfo/functions' },
  { label: 'Harvard Center on the Developing Child: Brain Architecture', href: 'https://developingchild.harvard.edu/science/key-concepts/brain-architecture/' },
  { label: 'Haavik et al. 2021, Eur J Appl Physiol 121(10):2675-2720: the contemporary model of vertebral column joint dysfunction', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8416873/' },
  { label: 'Lelic et al. 2016, Neural Plasticity: spinal joint manipulation and sensorimotor integration in the prefrontal cortex (adults)', href: 'https://pubmed.ncbi.nlm.nih.gov/27047694/' },
  { label: 'Todd et al. 2015, J Manipulative Physiol Ther 38(9):699-712: adverse events in infants and children', href: 'https://pubmed.ncbi.nlm.nih.gov/25439034/' },
  { label: 'Miller and Benfield 2008, J Manipulative Physiol Ther 31(6):419-423: children younger than 3 years', href: 'https://pubmed.ncbi.nlm.nih.gov/18722196/' },
  { label: 'Alcantara et al. 2009, Explore 5(5):290-295: safety and effectiveness of pediatric chiropractic survey', href: 'https://pubmed.ncbi.nlm.nih.gov/19733815/' },
  { label: 'Hawk et al. 2016, J Manipulative Physiol Ther 39(3):158-168: best practices for chiropractic care of children', href: 'https://pubmed.ncbi.nlm.nih.gov/27040034/' },
  { label: 'Driehuis et al. 2019, PLoS One 14(6):e0218940: spinal manual therapy in infants, children and adolescents, a systematic review', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6592551/' },
  { label: 'CDC: Learn the Signs. Act Early.', href: 'https://www.cdc.gov/act-early/index.html' },
  { label: 'CDC: How much sleep do I need?', href: 'https://www.cdc.gov/sleep/about/index.html' },
  { label: 'CDC: physical activity guidelines for children and teens', href: 'https://www.cdc.gov/physical-activity-basics/guidelines/children.html' },
  { label: 'American Academy of Pediatrics: School backpack safety', href: 'https://www.healthychildren.org/English/safety-prevention/at-play/Pages/backpack-safety.aspx' },
  { label: 'American Academy of Pediatrics: Family Media Plan', href: 'https://www.healthychildren.org/English/fmp/Pages/MediaPlan.aspx' },
]

export const TIPS = [
  { id: 'sleep', title: 'Sleep, steady and simple', items: [
    'Go to bed and get up at the same time every day, weekends too.',
    'Keep your bedroom quiet, dark and cool.',
    'Turn screens off at least 30 minutes before bed.',
    'Skip big meals and alcohol close to bedtime, and caffeine in the afternoon or evening.',
  ], note: 'Most adults need 7 or more hours a night. If you regularly have trouble sleeping, talk with your doctor.',
     sources: [{ label: 'CDC: About sleep', href: 'https://www.cdc.gov/sleep/about/index.html' }] },
  { id: 'screens', title: 'Screens, sitting and breaks', items: [
    'Break up long sitting. Stand up and move often.',
    'Every 20 minutes, look at something 20 feet away for 20 seconds.',
    'Charge your phone outside the bedroom.',
    'Pick screen free times as a family, like meals.',
  ], note: 'Small breaks add up. Pick one to try today.',
     sources: [{ label: 'American Academy of Ophthalmology: the 20-20-20 rule', href: 'https://www.aao.org/eye-health/tips-prevention/computer-usage' }, { label: 'American Academy of Pediatrics: Family Media Plan', href: 'https://www.healthychildren.org/English/fmp/Pages/MediaPlan.aspx' }] },
  { id: 'stress', title: 'Calm tools anyone can try', items: [
    'Slow, deep breathing can bring on your body\'s relaxation response.',
    'Relaxing your muscles one group at a time, or picturing a calm place, are other options.',
    'If stress feels like too much, talk with your doctor.',
  ], note: 'Relaxation methods add to your care. They do not replace it.',
     sources: [{ label: 'NCCIH: Relaxation techniques, what you need to know', href: 'https://www.nccih.nih.gov/health/relaxation-techniques-what-you-need-to-know' }] },
]

export const ASK_ME_3 = [
  'What is my main problem?',
  'What do I need to do?',
  'Why is it important for me to do this?',
]

export const VISIT_QUESTIONS = [
  'What did you find in my exam today?',
  'What is the plan, and how long might it take?',
  'What can I do at home between visits?',
  'Are there other options I should know about?',
]

export const QUESTION_TIPS = [
  'Write your questions on your phone before you go in.',
  'Ask until it makes sense. It is fine to ask again.',
  'Bring a family member or friend if it helps.',
  'Write down the answers, or ask for them in writing.',
]

export const QUESTION_SOURCES: SourceLink[] = [
  { label: 'IHI: Ask Me 3', href: 'https://www.ihi.org/library/tools/ask-me-3-good-questions-your-good-health' },
  { label: 'AHRQ: Questions Are the Answer', href: 'https://www.ahrq.gov/questions/index.html' },
]
