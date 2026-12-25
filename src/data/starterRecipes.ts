import { Recipe } from '../types/recipe';
import ciabattaImg from '../assets/images/ciabatta_broetchen_1797730200509.jpg';
import pizzaDoughImg from '../assets/images/pizza_teig_1797730202222.jpg';
import pizzaSauceImg from '../assets/images/pizzaso_e_tomatensauce_1797734424430.jpg';
import butterCookiesImg from '../assets/images/butterplaetzchen_verzierung_1797770288197.jpg';

const PIZZA_SAUCE_IMAGE = pizzaSauceImg;
const BUTTER_COOKIES_IMAGE = butterCookiesImg;

const LEGACY_ASSET_MAP: Record<string, string> = {
  '/src/assets/images/ciabatta_broetchen_1797730200509.jpg': ciabattaImg,
  '/src/assets/images/pizza_teig_1797730202222.jpg': pizzaDoughImg,
  '/src/assets/images/pizzaso_e_tomatensauce_1797734424430.jpg': pizzaSauceImg,
  '/src/assets/images/butterplaetzchen_verzierung_1797770288197.jpg': butterCookiesImg,
};

export const DEFAULT_RECIPE_COVERS: Record<string, string> = {
  'ciabatta-broetchen-backstahl': ciabattaImg,
  'pizza-grundteig-backstein': pizzaDoughImg,
  'klassische-pizzasosse': PIZZA_SAUCE_IMAGE,
  'pizzasosse': PIZZA_SAUCE_IMAGE,
  'pizzasoße': PIZZA_SAUCE_IMAGE,
  'pizzasauce': PIZZA_SAUCE_IMAGE,
  'pizza-sosse': PIZZA_SAUCE_IMAGE,
  'pizza-sauce': PIZZA_SAUCE_IMAGE,
  'butterplaetzchen-verzierung': BUTTER_COOKIES_IMAGE,
};

const GENERATED_IMAGE_URLS = new Set<string>([
  ciabattaImg,
  pizzaDoughImg,
  pizzaSauceImg,
  butterCookiesImg,
  ...Object.keys(LEGACY_ASSET_MAP),
]);

export const STARTER_RECIPES: Recipe[] = [
  {
    id: 'ciabatta-broetchen-backstahl',
    title: 'Ciabatta-Brötchen (Backstahl)',
    subtitle: 'Außen knusprig, innen luftig – komplett von Hand',
    baseServings: 8,
    servingsLabel: 'Stück',
    prepMode: 'Von Hand',
    imageIsAiGenerated: true,
    keywords: ['Brot', 'Brötchen', 'Backstahl', 'Von Hand', 'Kalte Gare'],
    equipment: [
      'Große Schüssel (mit Abdeckung)',
      'Backstahl',
      'Backpapier',
      'Untere Schale oder Sprühflasche (für Dampf)',
      'Kuchengitter / Rost',
    ],
    adaptiveConfig: {
      supportsYeastSwitch: true,
      dryYeastRatio: 1 / 3,
      yeastTipStepIds: [1],
      dryYeastTip:
        'Hinweis (Trockenhefe): Du kannst Trockenhefe direkt mit dem Mehl vermischen oder kurz in etwas lauwarmem Wasser aktivieren.',
      defaultSchedule: 'next-day',
      schedulePresets: [
        {
          key: 'same-day',
          label: 'Heute essen (gleicher Tag)',
          shortLabel: 'Heute',
          description:
            'Ohne Kühlschrank: kürzere Stockgare bei Raumtemperatur, der Akklimatisieren-Schritt entfällt.',
          yeastFactor: 1.5,
          stepOverrides: [
            {
              stepId: 4,
              icon: 'Clock',
              title: 'Stockgare (Raumtemperatur)',
              text: 'Teig abgedeckt bei Raumtemperatur (ca. 20–22 °C) ruhen lassen, bis er sich deutlich vergrößert hat. Die kalte Gare entfällt.',
              timerSec: 7200,
            },
            {
              stepId: 5,
              omit: true,
            },
          ],
        },
        {
          key: 'next-day',
          label: 'Für morgen vorbereiten (ca. 24h)',
          shortLabel: 'Morgen (24h)',
          description: 'Standard-Kühlschrankgare über Nacht (12 Std.) mit anschließendem Entspannen.',
          yeastFactor: 1,
        },
        {
          key: 'in-two-days',
          label: 'Für übermorgen vorbereiten (ca. 48h)',
          shortLabel: 'Übermorgen (48h)',
          description:
            'Verlängerte kalte Gare (44 Std.) für noch mehr Aroma – Hefemenge wird dezent reduziert.',
          yeastFactor: 0.7,
          stepOverrides: [
            {
              stepId: 4,
              icon: 'Snowflake',
              title: 'Kalte Gare (44 Std.)',
              text: 'Abgedeckt im Kühlschrank (ca. 4–6 °C) langsam reifen lassen. Durch die lange Reifezeit wurde die Hefemenge dezent reduziert.',
              timerSec: 158400,
            },
          ],
        },
      ],
    },
    ingredients: [
      { name: 'Weizenmehl Type 550', amount: 500, unit: 'g' },
      { name: 'Wasser (kalt)', amount: 380, unit: 'ml', note: '75–78% Hydration' },
      { name: 'Salz', amount: 11, unit: 'g' },
      { name: 'Frischhefe', amount: 4, unit: 'g' },
      { name: 'Olivenöl extra', amount: 18, unit: 'ml' },
      { name: 'Zucker/Honig/Backmalz', amount: 5, unit: 'g', optional: true },
      { name: 'Hartweizengrieß', amount: 0, unit: 'n.B.', note: 'zum Arbeiten' },
    ],
    steps: [
      {
        id: 1,
        icon: 'Utensils',
        title: 'Ansetzen & Autolyse',
        text: 'Wasser, Hefe (und ggf. Malz/Honig) verrühren. Mehl und Salz zugeben und grob vermischen, bis kein trockenes Mehl mehr sichtbar ist. Abgedeckt ruhen lassen.',
        timerSec: 1500,
      },
      {
        id: 2,
        icon: 'Droplets',
        title: 'Öl einarbeiten',
        text: 'Olivenöl über den Teig geben und mit nassen Händen von außen nach innen einfalten.',
        timerSec: null,
      },
      {
        id: 3,
        icon: 'Repeat',
        title: 'Stretch & Fold',
        text: 'Mit nassen Händen an einer Seite unter den Teig greifen, hochziehen und zur Mitte klappen (Schüssel viertelweise drehen).',
        timerSec: 2700,
        repeat: 4,
      },
      {
        id: 4,
        icon: 'Snowflake',
        title: 'Kalte Gare',
        text: 'Abgedeckt im Kühlschrank reifen lassen.',
        timerSec: 43200,
      },
      {
        id: 5,
        icon: 'Clock',
        title: 'Aklimatisieren',
        text: 'Schüssel aus dem Kühlschrank nehmen und den Teig entspannen lassen.',
        timerSec: 4500,
      },
      {
        id: 6,
        icon: 'Flame',
        title: 'Backstahl vorheizen',
        text: 'Backstahl (mittlere Schiene) bei 250 °C Ober-/Unterhitze gründlich durchwärmen lassen. Während der Backstahl vorheizt, direkt parallel mit Schritt 7 (Abstechen & Formen) und anschließend Schritt 8 (Stückgare) fortfahren.',
        timerSec: 2100,
        parallelGroup: 'vorheizen-und-formen',
        parallelWith: 7,
      },
      {
        id: 7,
        icon: 'Scissors',
        title: 'Abstechen & Formen',
        text: 'Teig auf viel Grieß/Mehl kippen (nicht kneten!) und in Rechtecke abstechen. Auf Backpapier legen.',
        timerSec: null,
        parallelGroup: 'vorheizen-und-formen',
        parallelWith: 6,
      },
      {
        id: 8,
        icon: 'Timer',
        title: 'Stückgare',
        text: 'Abgedeckt ruhen lassen, bis die Teiglinge leicht aufgegangen sind.',
        timerSec: 1500,
        parallelGroup: 'vorheizen-und-formen',
        parallelWith: 6,
      },
      {
        id: 9,
        icon: 'Cloud',
        title: 'Einschießen & Dampf',
        text: 'Brötchen auf den Stahl ziehen, sofort 50–100 ml heißes Wasser in die untere Schale gießen (oder sprühen) und Tür schließen.',
        timerSec: 600,
      },
      {
        id: 10,
        icon: 'Thermometer',
        title: 'Ausbacken',
        text: 'Dampf kurz ablassen, auf 220–230 °C reduzieren und goldbraun backen, bis sie beim Klopfen hohl klingen.',
        timerSec: 600,
      },
      {
        id: 11,
        icon: 'Wind',
        title: 'Abkühlen',
        text: 'Auf einem Rost auskühlen lassen, damit die Krume nachsetzt.',
        timerSec: 1200,
      },
    ],
  },
  {
    id: 'pizza-grundteig-backstein',
    title: 'Pizza-Teig (Backstein-Basis)',
    subtitle: 'Luftiger Grundteig mit kurzer Ruhephase und Falt-Schritten',
    baseServings: 4,
    servingsLabel: 'Teiglinge',
    prepMode: 'Von Hand',
    imageIsAiGenerated: true,
    keywords: ['Pizza', 'Backstein', 'Von Hand', 'Hefeteig'],
    equipment: ['Große Schüssel (mit Abdeckung)', 'Backstein'],
    adaptiveConfig: {
      supportsYeastSwitch: true,
      dryYeastRatio: 1 / 3,
      yeastTipStepIds: [2],
      dryYeastTip:
        'Hinweis (Trockenhefe): Du kannst Trockenhefe direkt unter das Mehl mischen oder kurz mit etwas lauwarmem Wasser anrühren.',
      defaultSchedule: 'same-day',
      schedulePresets: [
        {
          key: 'same-day',
          label: 'Heute essen (gleicher Tag)',
          shortLabel: 'Heute',
          description: 'Schneller Grundteig mit kurzer Ruhephase bei Raumtemperatur.',
          yeastFactor: 1,
        },
        {
          key: 'next-day',
          label: 'Für morgen vorbereiten (ca. 24h)',
          shortLabel: 'Morgen (24h)',
          description: '24 Std. kalte Gare im Kühlschrank für feinere Porung und mehr Aroma.',
          yeastFactor: 0.8,
          stepOverrides: [
            {
              stepId: 4,
              icon: 'Snowflake',
              title: 'Teiglinge formen & Kalte Gare',
              text: 'In 4 Kugeln abstechen, straff schleifen und abgedeckt im Kühlschrank (4–6 °C) reifen lassen. Vor dem Backen ca. 60 Min. bei Raumtemperatur entspannen lassen.',
              timerSec: 86400,
            },
          ],
        },
        {
          key: 'in-two-days',
          label: 'Für übermorgen vorbereiten (ca. 48h)',
          shortLabel: 'Übermorgen (48h)',
          description: '48 Std. kalte Gare – Hefemenge wird dezent reduziert.',
          yeastFactor: 0.6,
          stepOverrides: [
            {
              stepId: 4,
              icon: 'Snowflake',
              title: 'Teiglinge formen & Kalte Gare (48 Std.)',
              text: 'In 4 Kugeln abstechen, straff schleifen und abgedeckt im Kühlschrank (4–6 °C) 48 Std. reifen lassen. Hefemenge wurde dezent reduziert; vor dem Backen ca. 60–90 Min. akklimatisieren lassen.',
              timerSec: 172800,
            },
          ],
        },
      ],
    },
    ingredients: [
      { name: 'Weizenmehl (Typ 405 oder 550)', amount: 600, unit: 'g' },
      { name: 'Wasser (kalt)', amount: 390, unit: 'ml' },
      { name: 'Salz', amount: 15, unit: 'g' },
      { name: 'Frischhefe', amount: 2, unit: 'g' },
      { name: 'Olivenöl', amount: 1, unit: 'EL' },
    ],
    steps: [
      {
        id: 1,
        icon: 'Utensils',
        title: 'Autolyse / Grobes Mischen',
        text: 'Mehl und kaltes Wasser kurz vermengen, bis kein trockenes Mehl mehr sichtbar ist.',
        timerSec: 900,
      },
      {
        id: 2,
        icon: 'Droplets',
        title: 'Hefe & Salz einarbeiten',
        text: 'Hefe einrühren, nach 2 Minuten Salz und Olivenöl zugeben und geschmeidig kneten.',
        timerSec: 600,
      },
      {
        id: 3,
        icon: 'Repeat',
        title: 'Teig falten (Stretch & Fold)',
        text: 'Teig am Rand packen, leicht hochziehen und zur Mitte falten. Schüssel viertel Tour drehen, 4x wiederholen.',
        timerSec: 900,
      },
      {
        id: 4,
        icon: 'Timer',
        title: 'Teiglinge formen & ruhen',
        text: 'In 4 Kugeln abstechen, straff schleifen und abgedeckt gehen lassen.',
        timerSec: 1800,
      },
    ],
  },
  {
    id: 'klassische-pizzasosse',
    title: 'Pizzasoße (San-Marzano-Basis)',
    subtitle: 'Aromatisch, schnell angerührt – ohne langes Einkochen',
    baseServings: 4,
    servingsLabel: 'Pizzen',
    prepMode: 'Von Hand',
    imageIsAiGenerated: true,
    keywords: ['Pizza', 'Soße', 'Tomate', 'Von Hand', 'Schnell'],
    equipment: ['Schüssel (mit Abdeckung)', 'Gabel'],
    ingredients: [
      { name: 'San-Marzano-Tomaten (geschält, Dose)', amount: 400, unit: 'g' },
      { name: 'Olivenöl extra', amount: 15, unit: 'ml' },
      { name: 'Salz', amount: 4, unit: 'g' },
      { name: 'Knoblauchzehe', amount: 1, unit: 'Zehe', note: 'fein gehackt oder gepresst', optional: true },
      { name: 'Oregano (getrocknet)', amount: 1, unit: 'TL' },
      { name: 'Basilikum (frisch)', amount: 0, unit: 'n.B.', note: 'ein paar Blätter, gezupft' },
      { name: 'Zucker & schwarzer Pfeffer', amount: 0, unit: 'n.B.', note: 'zum Abschmecken', optional: true },
    ],
    steps: [
      {
        id: 1,
        icon: 'Utensils',
        title: 'Tomaten zerdrücken',
        text: 'Geschälte Tomaten in eine Schüssel geben und von Hand oder mit einer Gabel grob zerdrücken (nicht schaumig pürieren, damit die Soße schön sämig bleibt).',
        timerSec: null,
      },
      {
        id: 2,
        icon: 'Droplets',
        title: 'Würzen & abschmecken',
        text: 'Olivenöl, Salz, Oregano und optional fein gehackten Knoblauch unterrühren. Frisches Basilikum zerzupfen und unterheben. Nach Geschmack mit einer Prise Zucker und Pfeffer abrunden.',
        timerSec: null,
      },
      {
        id: 3,
        icon: 'Clock',
        title: 'Durchziehen lassen',
        text: 'Soße abgedeckt kurz ziehen lassen, damit sich die Aromen verbinden. Direkt dünn auf den ausgerollten Pizzaboden streichen.',
        timerSec: 900,
      },
    ],
  },
  {
    id: 'butterplaetzchen-verzierung',
    title: 'Butterplätzchen (mit Verzierung)',
    subtitle: 'Klassischer Mürbeteig, goldgelb gebacken und bunt verziert',
    baseServings: 40,
    servingsLabel: 'Plätzchen',
    prepMode: 'Von Hand',
    imageIsAiGenerated: true,
    keywords: ['Plätzchen', 'Weihnachten', 'Backen', 'Mürbeteig', 'Verzierung'],
    equipment: [
      'Frischhaltefolie oder Dose',
      'Nudelholz',
      'Ausstechformen',
      'Backbleche & Backpapier',
      'Kuchengitter',
      'Blechdosen',
    ],
    adaptiveConfig: {
      supportsYeastSwitch: false,
      schedulePresets: [],
    },
    ingredients: [
      { name: 'Weizenmehl (Type 405)', amount: 250, unit: 'g' },
      { name: 'Butter (kalt, in Stücken)', amount: 125, unit: 'g' },
      { name: 'Zucker', amount: 100, unit: 'g' },
      { name: 'Vanillezucker / Mark einer Vanilleschote', amount: 1, unit: 'Pck.', optional: true },
      { name: 'Ei (Größe M, zimmerwarm)', amount: 1, unit: 'Stück' },
      { name: 'Salz', amount: 1, unit: 'Prise', note: 'ca. 0,5 g' },
      { name: 'Puderzucker (für Zuckerguss)', amount: 150, unit: 'g', optional: true },
      { name: 'Zitronensaft (oder Wasser für Guss)', amount: 2, unit: 'EL', optional: true },
      { name: 'Streusel / Schokoglasur', amount: 0, unit: 'n.B.', optional: true, note: 'nach Geschmack' },
    ],
    steps: [
      {
        id: 1,
        icon: 'Utensils',
        title: 'Teig rasch verkneten',
        text: 'Mehl, kalte Butterstücke, Zucker, Vanille, Ei und eine Prise Salz zügig zu einem glatten Mürbeteig verkneten (nicht zu lange kneten, sonst wird er zäh).',
        timerSec: null,
      },
      {
        id: 2,
        icon: 'Snowflake',
        title: 'Teig kaltstellen',
        text: 'Den Teig zu einer flachen Scheibe formen, in Frischhaltefolie oder eine Dose wickeln und im Kühlschrank ruhen lassen.',
        timerSec: 3600,
      },
      {
        id: 3,
        icon: 'Scissors',
        title: 'Ausrollen & Ausstechen',
        text: 'Teig auf leicht bemehlter Arbeitsfläche ca. 3–4 mm dick ausrollen, Motive ausstechen und auf mit Backpapier belegte Bleche legen.',
        timerSec: null,
      },
      {
        id: 4,
        icon: 'Snowflake',
        title: 'Rohlinge kurz kühlen',
        text: 'Die ausgestochenen Plätzchen kurz kaltstellen, damit sie beim Backen ihre Form behalten.',
        timerSec: 900,
      },
      {
        id: 5,
        icon: 'Flame',
        title: 'Ofen vorheizen',
        text: 'Den Backofen auf 180 °C Ober-/Unterhitze (oder 160 °C Umluft) vorheizen.',
        timerSec: 600,
      },
      {
        id: 6,
        icon: 'Timer',
        title: 'Plätzchen backen',
        text: 'Auf mittlerer Schiene hellgoldgelb backen (Ränder leicht gebräunt). Nach Ablauf kurz prüfen und bei Bedarf 1–2 Minuten nachziehen lassen.',
        timerSec: 600,
      },
      {
        id: 7,
        icon: 'Wind',
        title: 'Vollständig abkühlen lassen',
        text: 'Plätzchen mit dem Backpapier vom Blech ziehen und auf einem Kuchengitter komplett auskühlen lassen, bevor verziert wird.',
        timerSec: 1800,
      },
      {
        id: 8,
        icon: 'Droplets',
        title: 'Guss anrühren & verzieren',
        text: 'Puderzucker mit Zitronensaft oder Wasser klumpenfrei zu einem dickflüssigen Guss verrühren. Plätzchen bestreichen, besprühen oder mit Streuseln bzw. Schokolade verzieren.',
        timerSec: null,
      },
      {
        id: 9,
        icon: 'Clock',
        title: 'Verzierung trocknen lassen',
        text: 'Die verzierten Plätzchen ungestört trocknen bzw. fest werden lassen, bevor sie luftdicht in Blechdosen geschichtet werden.',
        timerSec: 2700,
      },
    ],
  },
];

export function getRecipeCoverImage(recipe: Recipe): string | undefined {
  if (recipe.imageUrl?.trim()) {
    const trimmed = recipe.imageUrl.trim();
    return LEGACY_ASSET_MAP[trimmed] ?? trimmed;
  }
  if (DEFAULT_RECIPE_COVERS[recipe.id]) {
    return DEFAULT_RECIPE_COVERS[recipe.id];
  }
  const search = `${recipe.id} ${recipe.title}`.toLowerCase();
  if (/pizza\s*-?\s*(soß|soss|sauce)|tomaten\s*-?\s*(soß|soss|sauce)/.test(search)) {
    return PIZZA_SAUCE_IMAGE;
  }
  if (/butterpl(ä|ae)tzchen/.test(search)) {
    return BUTTER_COOKIES_IMAGE;
  }
  return undefined;
}

export function isRecipeImageAiGenerated(recipe: Recipe): boolean {
  if (typeof recipe.imageIsAiGenerated === 'boolean') {
    return recipe.imageIsAiGenerated;
  }
  const resolved = getRecipeCoverImage(recipe);
  if (!resolved) return false;
  if (GENERATED_IMAGE_URLS.has(resolved)) return true;
  if (recipe.imageUrl?.trim() && GENERATED_IMAGE_URLS.has(recipe.imageUrl.trim())) return true;
  return false;
}
