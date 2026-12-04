import { PEPTIDE_DESCRIPTIONS_EN } from './peptides-descriptions-en.js';

export const PEPTIDE_CATEGORIES = [
  'Adelgazamiento',
  'Anti-aging',
  'Antioxidante',
  'Biorregulador',
  'Cardiovascular',
  'Estética',
  'GH / Secretagogos',
  'Hormonal',
  'Inmunidad',
  'Metabolismo',
  'Neuroprotección',
  'Nootrópicos',
  'Performance',
  'Recuperación',
  'Sexual',
  'Sueño / Recuperación'
] as const;

export type PeptideCategory = (typeof PEPTIDE_CATEGORIES)[number];

export type PeptideProtocolMeta = {
  sourceUrl: string;
  sourceTab: string;
  sourceProtocolSummaryEs: string;
  sectionsEs: readonly string[];
  publicationStatus: 'requires_clinical_review';
};

export type PeptideResearchMeta = {
  sourceTab: string;
  sourceListedLinks: readonly string[];
  unresolvedSourceLinks: number;
};

type PeptideResearchProfile = {
  aliases: readonly string[];
  evidence: Record<'en' | 'es', {
    classification: string;
    mechanism: string;
    findings: string;
    limitations: string;
  }>;
};

export type PeptideEntry = {
  id: number;
  name: string;
  sourceCategory: PeptideCategory;
  packageLabels: readonly string[];
  sourceNewBadge: boolean;
  sourceUrl: string;
  descriptionEs: string;
  descriptionEn: string;
  protocol: PeptideProtocolMeta;
  research: PeptideResearchMeta;
  researchProfile?: PeptideResearchProfile;
  imageAltText: string;
};

const NNMT_INHIBITOR_STUDY = 'https://pubmed.ncbi.nlm.nih.gov/29155147/';

const FIVE_AMINO_1MQ_PROFILE: PeptideResearchProfile = {
  aliases: ['5A1MQ', '5-amino-1-methylquinolinium'],
  evidence: {
    es: {
      classification: 'Inhibidor de la NNMT de molécula pequeña',
      mechanism: 'La enzima nicotinamida N-metiltransferasa (NNMT) utiliza S-adenosilmetionina (SAM) para metilar la nicotinamida. El 5-Amino-1MQ inhibe esta enzima.',
      findings: 'En células grasas cultivadas, los investigadores observaron un aumento de NAD+ y una reducción de la acumulación de lípidos. En ratones con obesidad inducida por la dieta, observaron reducciones del peso corporal y de la masa de tejido adiposo blanco.',
      limitations: 'El estudio se realizó en células y ratones. Estos resultados no establecen la eficacia, la seguridad ni la vida media en personas.',
    },
    en: {
      classification: 'Small-molecule NNMT inhibitor',
      mechanism: 'Nicotinamide N-methyltransferase (NNMT) uses S-adenosylmethionine (SAM) to methylate nicotinamide. 5-Amino-1MQ inhibits this enzyme.',
      findings: 'In cultured fat cells, researchers observed increased NAD+ and reduced lipid accumulation. In mice with diet-induced obesity, they observed reductions in body weight and white adipose tissue mass.',
      limitations: 'The study used cells and mice. These findings do not establish efficacy, safety, or half-life in humans.',
    },
  },
};

export const PEPTIDE_CATALOG_META = {
  formatVersion: 1,
  sourceUrl: 'https://peptide-planner-hub.lovable.app/library',
  sourceLanguage: 'es',
  contentNotes: {
    descriptions: 'Original Spanish summaries based on the detail pages.',
    protocols:
      'Publisher protocol labels and section summaries for editorial review. Dosing instructions and preparation steps are excluded.',
    research:
      'Specific links as listed by the source. Paper identity, relevance and conclusions have not been independently verified. Unresolved links count placeholders and generic links to a search portal.',
    images: 'Source page and header image alt text. Direct asset URLs and image files are excluded.'
  }
} as const;

type RawPeptideTuple = readonly [
  id: number,
  name: string,
  sourceCategory: PeptideCategory,
  packageLabels: readonly string[],
  sourceNewBadge: boolean,
  descriptionEs: string,
  sourceProtocolSummaryEs: string,
  sectionsEs: readonly string[],
  sourceListedLinks: readonly string[],
  unresolvedSourceLinks: number
];

const STD_SECTIONS = ['Dosis por indicación', 'Fases del protocolo', 'Reconstitución'] as const;
const KHAVINSON_SECTIONS = ['Fases del protocolo', 'Reconstitución'] as const;
const KHAVINSON_LINKS = [
  'https://pubmed.ncbi.nlm.nih.gov/24003726/',
  'https://pubmed.ncbi.nlm.nih.gov/14523363/',
  'https://pubmed.ncbi.nlm.nih.gov/11276315/',
  'https://pubmed.ncbi.nlm.nih.gov/19827673/',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC8619776/'
] as const;

const RAW_PEPTIDES: readonly RawPeptideTuple[] = [
  [1, '5-Amino-1MQ', 'Metabolismo', ['10mg Vial', '50mg Vial'], false, 'Inhibidor de molécula pequeña de la enzima NNMT, estudiado en modelos de metabolismo energético.', 'Subcutáneo', STD_SECTIONS, [NNMT_INHIBITOR_STUDY], 2],
  [2, 'Adamax', 'Nootrópicos', ['10mg Vial'], false, 'Heptapéptido sintético emparentado con Semax que se investiga en modelos de función neuronal.', 'Estándar gradual', STD_SECTIONS, [], 4],
  [3, 'AICAR', 'Performance', ['50mg Vial'], false, 'Compuesto relacionado con la adenosina empleado en estudios de activación de AMPK y metabolismo celular.', 'Estándar gradual', STD_SECTIONS, [], 4],
  [4, 'AOD-9604', 'Adelgazamiento', ['2mg Vial', '5mg Vial'], false, 'Fragmento modificado de la hormona del crecimiento humano, estudiado por su relación con el metabolismo de los lípidos.', 'Estándar gradual', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/11146367/'], 3],
  [5, 'Ara-290', 'Neuroprotección', ['16mg Vial'], false, 'Péptido de once aminoácidos derivado de la eritropoyetina, investigado en modelos de lesión y dolor neuropático.', 'Estándar gradual', STD_SECTIONS, [], 4],
  [6, 'BPC-157', 'Recuperación', ['5mg Vial', '10mg Vial'], false, 'Péptido sintético de quince aminoácidos estudiado en modelos de reparación tisular.', 'Estándar gradual', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/40756949/', 'https://pubmed.ncbi.nlm.nih.gov/40789979/', 'https://pubmed.ncbi.nlm.nih.gov/40131143/', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11053547/', 'https://pubmed.ncbi.nlm.nih.gov/40005999/'], 5],
  [7, 'BPC-157 para Neuroprotección', 'Nootrópicos', [], false, 'Ficha de BPC-157 centrada en la investigación sobre el sistema nervioso.', 'Nootrópico', STD_SECTIONS, [], 4],
  [8, 'Cagrilintide', 'Adelgazamiento', ['5mg Vial', '10mg Vial'], false, 'Análogo de amilina diseñado para prolongar su acción, estudiado en el control del peso.', 'Subcutáneo, escalonado', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/34798060/', 'https://pubmed.ncbi.nlm.nih.gov/37364590/'], 4],
  [9, 'Cardiogen', 'Cardiovascular', ['20mg Vial'], false, 'Tetrapéptido sintético que el catálogo relaciona con la investigación sobre el tejido cardíaco.', 'Estándar gradual', STD_SECTIONS, KHAVINSON_LINKS, 5],
  [10, 'Cartalax', 'Anti-aging', ['20mg Vial'], false, 'Tripéptido sintético que el catálogo relaciona con la investigación sobre cartílago y articulaciones.', 'Estándar', STD_SECTIONS, KHAVINSON_LINKS, 1],
  [11, 'Cerebrolysin - Neurotrófico Peptídico', 'Nootrópicos', [], false, 'Ficha de la mezcla peptídica Cerebrolysin centrada en el contexto de la recuperación neurológica.', 'Subcutáneo', STD_SECTIONS, [], 0],
  [12, 'Cerebrolysin', 'Nootrópicos', ['60mg Vial'], false, 'Preparado de origen porcino compuesto por una mezcla de péptidos, estudiado en trastornos neurológicos.', 'Intramuscular o intravenoso', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/20656516/'], 2],
  [13, 'Chonluten', 'Biorregulador', ['20mg Vial'], false, 'Péptido de la escuela Khavinson que el catálogo asocia con la mucosa de las vías respiratorias.', 'Khavinson, estándar general', KHAVINSON_SECTIONS, KHAVINSON_LINKS, 0],
  [14, 'CJC-1295 DAC', 'GH / Secretagogos', ['2mg Vial', '5mg Vial'], false, 'Análogo de la hormona liberadora de la hormona del crecimiento, con un complejo DAC que prolonga su acción.', 'Estándar', STD_SECTIONS, [], 1],
  [15, 'CJC-1295 NO DAC', 'GH / Secretagogos', ['5mg Vial'], false, 'Análogo de la hormona liberadora de la hormona del crecimiento identificado en el catálogo como la variante sin DAC.', 'Estándar', STD_SECTIONS, [], 1],
  [16, 'Cortagen', 'Nootrópicos', ['20mg Vial'], false, 'Péptido de la escuela Khavinson que el catálogo vincula a la investigación de la corteza cerebral.', 'Khavinson, estándar general', KHAVINSON_SECTIONS, KHAVINSON_LINKS, 0],
  [17, 'Crystagen', 'Inmunidad', ['20mg Vial'], false, 'Péptido de la escuela Khavinson vinculado a estudios del timo y de la respuesta inmunitaria.', 'Khavinson, estándar general', KHAVINSON_SECTIONS, KHAVINSON_LINKS, 0],
  [18, 'Dihexa - Potenciador Cognitivo', 'Nootrópicos', [], false, 'Oligopéptido derivado de la angiotensina IV e investigado en modelos de cognición.', 'Oral o tópico', STD_SECTIONS, [], 2],
  [19, 'DSIP', 'Sueño / Recuperación', ['5mg Vial', '10mg Vial'], false, 'Neuropéptido conocido como péptido inductor del sueño delta, estudiado en relación con el sueño.', 'Estándar', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/16539679/'], 1],
  [20, 'Epithalon', 'Anti-aging', ['10mg Vial'], false, 'Tetrapéptido sintético investigado en el contexto de la telomerasa y del envejecimiento celular.', 'Khavinson, estándar', STD_SECTIONS, ['https://pmc.ncbi.nlm.nih.gov/articles/PMC12411320/', 'https://pubmed.ncbi.nlm.nih.gov/40141333/', 'https://pubmed.ncbi.nlm.nih.gov/12937682/'], 0],
  [21, 'FOXO4-DRI', 'Anti-aging', ['10mg Vial'], false, 'Péptido experimental diseñado para interferir con FOXO4 en estudios de células senescentes.', 'Senolítico, en pulsos', STD_SECTIONS, [], 1],
  [22, 'GHK-Cu', 'Anti-aging', ['50mg Vial', '100mg Vial'], false, 'Complejo de cobre y un tripéptido, estudiado en procesos de remodelación de tejidos y en aplicaciones cutáneas.', 'Subcutáneo', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/25861634/', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6073405/', 'https://pubmed.ncbi.nlm.nih.gov/35083444/', 'https://pubmed.ncbi.nlm.nih.gov/39963574/'], 1],
  [23, 'GHRP-2', 'GH / Secretagogos', ['5mg Vial', '10mg Vial'], false, 'Hexapéptido sintético que pertenece al grupo de los secretagogos de la hormona del crecimiento.', 'Estándar', STD_SECTIONS, [], 1],
  [24, 'GHRP-6', 'GH / Secretagogos', ['2mg Vial', '5mg Vial', '10mg Vial'], false, 'Hexapéptido secretagogo estudiado en relación con la liberación de la hormona del crecimiento y el apetito.', 'Estándar', STD_SECTIONS, [], 1],
  [25, 'Glutathione', 'Antioxidante', ['600mg Vial'], false, 'Tripéptido presente en el organismo que participa en el equilibrio de oxidación y reducción de las células.', 'Intramuscular', STD_SECTIONS, [], 1],
  [26, 'Gonadorelin', 'Hormonal', ['2mg Vial'], false, 'Forma sintética de la GnRH, hormona que regula la liberación hipofisaria de LH y FSH.', 'Estándar', STD_SECTIONS, [], 1],
  [27, 'HCG (5000IU Vial)', 'Hormonal', ['5000IU Vial'], false, 'Gonadotropina coriónica humana, una hormona glicoproteica relacionada con la función reproductiva.', 'Estándar', STD_SECTIONS, [], 1],
  [28, 'HGH 191AA (10IU Vial)', 'GH / Secretagogos', ['10IU Vial'], false, 'Hormona de crecimiento humana recombinante compuesta por 191 aminoácidos.', 'Subcutáneo nocturno, formulaciones magistrales para adultos', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/21525155/'], 0],
  [29, 'HMG (75IU Vial)', 'Hormonal', ['75IU Vial'], false, 'Gonadotropina menopáusica humana con actividad de FSH y LH.', 'Subcutáneo', STD_SECTIONS, [], 0],
  [30, 'IGF-1 LR3', 'GH / Secretagogos', ['1mg Vial'], false, 'Variante modificada del factor de crecimiento similar a la insulina tipo 1.', 'Estándar', STD_SECTIONS, [], 1],
  [31, 'Ipamorelin', 'GH / Secretagogos', ['5mg Vial', '10mg Vial'], false, 'Pentapéptido sintético estudiado por su capacidad de estimular la liberación de la hormona del crecimiento.', 'Estándar', STD_SECTIONS, [], 2],
  [32, 'Kisspeptin', 'Hormonal', ['10mg Vial'], false, 'Neuropéptido que participa en la regulación hormonal del eje reproductivo.', 'Estándar', STD_SECTIONS, [], 1],
  [33, 'KLOW', 'Recuperación', [], true, 'Mezcla de péptidos que el catálogo presenta en su categoría de recuperación.', 'KLOW', STD_SECTIONS, [], 2],
  [34, 'KPV', 'Inmunidad', ['10mg Vial'], false, 'Fragmento de tres aminoácidos derivado de la alfa-MSH, estudiado en modelos de inflamación.', 'Varias vías', STD_SECTIONS, [], 2],
  [35, 'L-Carnitine', 'Metabolismo', ['200mg Vial'], false, 'Compuesto que facilita el transporte de ácidos grasos de cadena larga hacia la mitocondria.', 'Subcutáneo', STD_SECTIONS, [], 0],
  [36, 'Livagen', 'Biorregulador', ['20mg Vial'], false, 'Péptido de la escuela Khavinson que el catálogo vincula al hígado.', 'Khavinson, estándar general', KHAVINSON_SECTIONS, KHAVINSON_LINKS, 0],
  [37, 'LL-37', 'Inmunidad', ['5mg Vial'], false, 'Péptido antimicrobiano humano de la familia de las catelicidinas.', 'Subcutáneo o tópico', STD_SECTIONS, [], 2],
  [38, 'Mazdutide', 'Adelgazamiento', ['5mg Vial', '10mg Vial'], false, 'Compuesto estudiado para el control del peso que activa los receptores de GLP-1 y glucagón.', 'Subcutáneo, escalonado', STD_SECTIONS, [], 2],
  [39, 'Melanotan II', 'Estética', ['10mg Vial'], false, 'Análogo sintético de la alfa-MSH que actúa sobre varios receptores de melanocortina.', 'Estándar', STD_SECTIONS, [], 1],
  [40, 'MGF', 'Recuperación', ['5mg Vial'], false, 'Variante relacionada con IGF-1, descrita en el contexto de la respuesta muscular a la carga mecánica.', 'Estándar', STD_SECTIONS, [], 1],
  [41, 'MOTS-C', 'Metabolismo', ['5mg Vial', '10mg Vial', '20mg Vial'], false, 'Péptido de origen mitocondrial investigado en la regulación del metabolismo y de la sensibilidad a la insulina.', 'Subcutáneo o intramuscular', STD_SECTIONS, [], 2],
  [42, 'NAD+', 'Anti-aging', ['500mg Vial', '1000mg Vial'], false, 'Coenzima que interviene en reacciones celulares de oxidación y reducción y en otras vías metabólicas.', 'Subcutáneo', STD_SECTIONS, [], 1],
  [43, 'Ovagen', 'Biorregulador', ['20mg Vial'], false, 'Péptido de la escuela Khavinson que el catálogo agrupa con fichas del hígado y del aparato digestivo.', 'Khavinson, estándar general', KHAVINSON_SECTIONS, KHAVINSON_LINKS, 0],
  [44, 'Oxytocin', 'Hormonal', ['5mg Vial', '10mg Vial'], false, 'Hormona y neuropéptido propio del organismo que interviene en procesos reproductivos y en la señalización social.', 'Estándar', STD_SECTIONS, [], 1],
  [45, 'P21 (Mimético de Cerebrolysin)', 'Nootrópicos', [], false, 'Péptido experimental que el catálogo presenta como mimético de Cerebrolysin en estudios sobre el sistema nervioso.', 'Subcutáneo', STD_SECTIONS, [], 0],
  [46, 'PE-22-28', 'Nootrópicos', ['10mg Vial'], false, 'Péptido experimental estudiado en relación con la señalización de PDE4 y la función neuronal.', 'Subcutáneo', STD_SECTIONS, [], 0],
  [47, 'Pinealon', 'Nootrópicos', ['20mg Vial'], false, 'Péptido de la escuela Khavinson que el catálogo relaciona con la glándula pineal y la función cerebral.', 'Khavinson, estándar general', KHAVINSON_SECTIONS, KHAVINSON_LINKS, 0],
  [48, 'PNC-27', 'Anti-aging', ['30mg Vial'], false, 'Péptido experimental investigado en modelos celulares de cáncer.', 'Subcutáneo', STD_SECTIONS, [], 0],
  [49, 'Prostamax', 'Biorregulador', ['20mg Vial'], false, 'Péptido de la escuela Khavinson que el catálogo vincula a la próstata.', 'Khavinson, estándar general', KHAVINSON_SECTIONS, KHAVINSON_LINKS, 0],
  [50, 'PT-141', 'Sexual', ['10mg Vial'], false, 'Agonista de receptores de melanocortina conocido como bremelanotida.', 'Estándar', STD_SECTIONS, [], 1],
  [51, 'Retatrutide', 'Adelgazamiento', ['5mg Vial', '10mg Vial', '20mg Vial', '30mg Vial'], true, 'Molécula que activa los receptores GIP, GLP-1 y glucagón, investigada en ensayos de obesidad y metabolismo.', 'Titulación gradual', STD_SECTIONS, ['https://www.nejm.org/doi/full/10.1056/NEJMoa2301972', 'https://www.sciencedirect.com/science/article/abs/pii/S014067362301053X', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12673447/', 'https://pubmed.ncbi.nlm.nih.gov/39318607/', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12190491/'], 4],
  [52, 'Selank - Ansiolítico Peptídico', 'Nootrópicos', [], false, 'Ficha temática de Selank centrada en la investigación sobre ansiedad.', 'Subcutáneo', STD_SECTIONS, [], 0],
  [53, 'Selank', 'Nootrópicos', ['5mg Vial', '10mg Vial'], false, 'Heptapéptido sintético relacionado con la tuftsina, estudiado en el contexto de la ansiedad y de la señalización neuronal.', 'Intranasal o subcutáneo', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/18454096/'], 1],
  [54, 'Semaglutide', 'Adelgazamiento', ['5mg Vial', '10mg Vial', '20mg Vial'], false, 'Análogo de GLP-1 estudiado en diabetes tipo 2 y control del peso.', 'Titulación gradual', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/33567185/', 'https://www.sciencedirect.com/science/article/abs/pii/S2213858725002268'], 3],
  [55, 'Semax - Péptido Nootrópico', 'Nootrópicos', [], false, 'Ficha temática sobre la investigación de Semax en procesos cognitivos.', 'Subcutáneo', STD_SECTIONS, [], 0],
  [56, 'Semax', 'Nootrópicos', ['5mg Vial', '10mg Vial'], false, 'Heptapéptido sintético derivado de un fragmento de ACTH, estudiado por sus efectos en el sistema nervioso.', 'Intranasal o subcutáneo', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/16996037/'], 1],
  [57, 'Sermorelin', 'GH / Secretagogos', ['5mg Vial', '10mg Vial'], false, 'Análogo de los primeros 29 aminoácidos de la hormona liberadora de la hormona del crecimiento.', 'Escalonado, formulaciones magistrales para adultos', STD_SECTIONS, ['https://www.ncbi.nlm.nih.gov/pmc/articles/PMC2699646/'], 1],
  [58, 'SLU-PP-332', 'Metabolismo', ['5mg Vial'], false, 'Compuesto experimental que se estudia por su actividad en receptores relacionados con el metabolismo energético.', 'Subcutáneo', STD_SECTIONS, [], 0],
  [59, 'SNAP-8', 'Estética', ['10mg Vial'], false, 'Octapéptido utilizado en investigación cosmética sobre líneas de expresión.', 'Subcutáneo', STD_SECTIONS, [], 0],
  [60, 'HGH Fragment 176-191', 'Adelgazamiento', ['2mg Vial', '5mg Vial', '10mg Vial'], true, 'Fragmento sintético de la hormona del crecimiento humana que comprende los aminoácidos 176 a 191.', 'Subcutáneo estándar', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/11707546/'], 5],
  [61, 'Survodutide', 'Adelgazamiento', ['10mg Vial'], false, 'Agonista de GLP-1 y glucagón estudiado en obesidad y en enfermedad hepática metabólica.', 'Subcutáneo, escalonado', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/38330987/'], 3],
  [62, 'TB-500', 'Recuperación', ['5mg Vial', '10mg Vial'], false, 'Ficha de TB-500 vinculada a la investigación de péptidos relacionados con la timosina beta-4.', 'Estándar', STD_SECTIONS, ['https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12753158/'], 2],
  [63, 'Tesamorelin', 'GH / Secretagogos', ['5mg Vial', '10mg Vial', '20mg Vial'], false, 'Análogo sintético de la hormona liberadora de la hormona del crecimiento, estudiado en lipodistrofia.', 'Subcutáneo nocturno', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/31611038/'], 2],
  [64, 'Testagen', 'Hormonal', ['20mg Vial'], false, 'Péptido de la escuela Khavinson que el catálogo vincula a la función testicular.', 'Khavinson, estándar general', KHAVINSON_SECTIONS, KHAVINSON_LINKS, 0],
  [65, 'Thymosin Alpha-1', 'Inmunidad', ['5mg Vial', '10mg Vial'], false, 'Péptido de 28 aminoácidos investigado por su papel en la regulación de la respuesta inmunitaria.', 'Estándar', STD_SECTIONS, [], 1],
  [66, 'Tirzepatide', 'Adelgazamiento', ['5mg Vial', '10mg Vial', '15mg Vial', '30mg Vial'], false, 'Molécula que activa los receptores GIP y GLP-1, estudiada en diabetes tipo 2 y control del peso.', 'Subcutáneo', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/35658024/', 'https://pubmed.ncbi.nlm.nih.gov/38547961/', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10667099/', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10714284/'], 4],
  [67, 'Vesugen', 'Cardiovascular', ['20mg Vial'], false, 'Péptido de la escuela Khavinson que el catálogo vincula a la investigación vascular.', 'Khavinson, estándar general', KHAVINSON_SECTIONS, KHAVINSON_LINKS, 0],
  [68, 'Vilon', 'Inmunidad', ['20mg Vial'], false, 'Dipéptido de la escuela Khavinson que el catálogo relaciona con la investigación inmunitaria.', 'Khavinson, estándar general', KHAVINSON_SECTIONS, KHAVINSON_LINKS, 0],
  [69, 'Tesamorelin + Ipamorelin (Blend 10mg)', 'GH / Secretagogos', ['5mg + 5mg Blend'], true, 'Combinación de tesamorelina e ipamorelina, dos compuestos asociados con la señalización de la hormona del crecimiento.', 'Subcutáneo, titulación gradual', STD_SECTIONS, ['https://www.ncbi.nlm.nih.gov/books/NBK548311/'], 6],
  [70, 'SS-31 (Elamipretide)', 'Anti-aging', ['5mg Vial', '10mg Vial'], true, 'Tetrapéptido sintético dirigido a la mitocondria, investigado en relación con la cardiolipina y la función mitocondrial.', 'Antienvejecimiento', STD_SECTIONS, [], 6],
  [71, 'Hexarelin', 'GH / Secretagogos', ['2mg Vial', '5mg Vial'], true, 'Hexapéptido sintético que actúa como secretagogo de la hormona del crecimiento a través del receptor de grelina.', 'Estándar', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/7957534/', 'https://pubmed.ncbi.nlm.nih.gov/7910650/', 'https://pubmed.ncbi.nlm.nih.gov/9846166/', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5392015/', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5632578/'], 0],
  [72, 'Thymalin', 'Inmunidad', ['10mg Vial'], true, 'Preparado de polipéptidos obtenidos del timo bovino, vinculado a la investigación sobre regulación inmunitaria.', 'Khavinson, tradicional', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/14523363/', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7686446/', 'https://www.sciencedirect.com/science/article/abs/pii/S0192056197000581', 'https://pubmed.ncbi.nlm.nih.gov/35408963/', 'https://www.sciencedirect.com/science/article/abs/pii/S0047637400001846'], 0],
  [73, 'VIP (Péptido Intestinal Vasoactivo)', 'Inmunidad', ['5mg Vial'], true, 'Neuropéptido humano de 28 aminoácidos que participa en la señalización vascular y en otros procesos fisiológicos.', 'Clínico, centros especializados', STD_SECTIONS, ['https://pubmed.ncbi.nlm.nih.gov/20203244/', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9555831/', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3738270/', 'https://clinicaltrials.gov/study/NCT04311697'], 0]
];

export const PEPTIDE_LIBRARY: readonly PeptideEntry[] = RAW_PEPTIDES.map(
  ([
    id,
    name,
    sourceCategory,
    packageLabels,
    sourceNewBadge,
    descriptionEs,
    sourceProtocolSummaryEs,
    sectionsEs,
    sourceListedLinks,
    unresolvedSourceLinks
  ]) => {
    const sourceUrl = `https://peptide-planner-hub.lovable.app/peptide/${id}`;
    return {
      id,
      name,
      sourceCategory,
      packageLabels,
      sourceNewBadge,
      sourceUrl,
      descriptionEs,
      descriptionEn: PEPTIDE_DESCRIPTIONS_EN[id] ?? '',
      protocol: {
        sourceUrl,
        sourceTab: 'Protocolos',
        sourceProtocolSummaryEs,
        sectionsEs,
        publicationStatus: 'requires_clinical_review' as const
      },
      research: {
        sourceTab: 'Investigación',
        sourceListedLinks,
        unresolvedSourceLinks
      },
      researchProfile: id === 1 ? FIVE_AMINO_1MQ_PROFILE : undefined,
      imageAltText: name
    };
  }
);
