type LocalizedText = { es: string; en: string };

export type ReviewedResearch = {
  level: 'computational' | 'preclinical' | 'human' | 'label' | 'regulatory' | 'retracted';
  mechanism: LocalizedText;
  findings: LocalizedText;
  source: { name: string; url: string };
  productLabel?: { name: string; url: string };
};

// Shared profiles are only used when both catalog entries identify the studied compound.
const profiles: readonly (ReviewedResearch & { ids: readonly number[] })[] = [
  {
    ids: [13], level: 'computational',
    mechanism: { es: 'Se ha modelado la interacción del tripéptido EDG con transportadores de aminoácidos y péptidos.', en: 'Interactions between the EDG tripeptide and amino-acid and peptide transporters have been modeled.' },
    findings: { es: 'El estudio calculó posibles interacciones con LAT y PEPT. El modelo no mide efectos en las vías respiratorias.', en: 'The study calculated potential interactions with LAT and PEPT. Its model does not measure effects in the airways.' },
    source: { name: 'Khavinson et al. · Biomolecules', url: 'https://doi.org/10.3390/biom13030552' },
  },
  {
    ids: [16], level: 'preclinical',
    mechanism: { es: 'Cortagen se investigó por su efecto en el crecimiento de explantes de corteza cerebral. El estudio no identificó una diana molecular.', en: 'Cortagen was investigated for its effects on cerebral cortex explant growth. The study did not identify a molecular target.' },
    findings: { es: 'En cultivos de tejido de rata se observó mayor crecimiento de explantes corticales. El experimento no evaluó recuperación neurológica en personas.', en: 'Cultured rat tissue showed greater cortical explant growth. The experiment did not assess neurological recovery in people.' },
    source: { name: 'Khavinson et al. · Tissue-specific effects of peptides', url: 'https://pubmed.ncbi.nlm.nih.gov/11713572/' },
  },
  {
    ids: [17], level: 'preclinical',
    mechanism: { es: 'El tripéptido EDP se investigó por sus efectos en tejidos y células del sistema inmunitario.', en: 'The EDP tripeptide was investigated for effects on immune-system tissues and cells.' },
    findings: { es: 'Una patente describe ensayos con tejido de timo de rata y cultivos de células tímicas. Estos experimentos no establecen un beneficio clínico.', en: 'A patent describes experiments with rat thymus tissue and thymic cell cultures. These experiments do not establish clinical benefit.' },
    source: { name: 'Patente / Patent · US8057810B2', url: 'https://patents.google.com/patent/US8057810B2/en' },
  },
  {
    ids: [43], level: 'computational',
    mechanism: { es: 'El estudio modeló posibles interacciones del tripéptido EDL con transportadores celulares.', en: 'The study modeled potential interactions between the EDL tripeptide and cellular transporters.' },
    findings: { es: 'Los cálculos evaluaron posibles modos de unión. No midieron efectos sobre el hígado ni el riñón.', en: 'The calculations evaluated potential binding modes. They did not measure effects on the liver or kidney.' },
    source: { name: 'Khavinson et al. · Biomolecules', url: 'https://doi.org/10.3390/biom13030552' },
  },
  {
    ids: [64], level: 'computational',
    mechanism: { es: 'Se estudió por simulación la posible interacción del tetrapéptido KEDG con transportadores celulares.', en: 'Simulations examined potential interactions between the KEDG tetrapeptide and cellular transporters.' },
    findings: { es: 'El trabajo estimó posiciones y energías de unión. No evaluó producción de testosterona ni función testicular en personas.', en: 'The work estimated binding positions and energies. It did not evaluate testosterone production or testicular function in people.' },
    source: { name: 'Khavinson et al. · Biomolecules', url: 'https://doi.org/10.3390/biom13030552' },
  },
  {
    ids: [9], level: 'preclinical',
    mechanism: { es: 'El tetrapéptido AEDR se ha investigado en modelos de lesión cardíaca. La diana clínica y el mecanismo en personas siguen sin establecerse.', en: 'The AEDR tetrapeptide has been investigated in models of cardiac injury. Its clinical target and mechanism in people remain unestablished.' },
    findings: { es: 'La patente describe experimentos de lesión miocárdica en animales. Una patente no demuestra eficacia clínica.', en: 'The patent describes myocardial injury experiments in animals. A patent does not demonstrate clinical efficacy.' },
    source: { name: 'Patente / Patent · US7662789B2', url: 'https://patents.google.com/patent/US7662789B2/en' },
  },
  {
    ids: [10], level: 'preclinical',
    mechanism: { es: 'El tripéptido AED se estudió por sus efectos sobre la expresión de marcadores de diferenciación del cartílago.', en: 'The AED tripeptide was studied for effects on the expression of cartilage differentiation markers.' },
    findings: { es: 'En células madre mesenquimales humanas cultivadas se observaron cambios en marcadores como SOX9 y colágeno tipo II. El estudio no midió regeneración de cartílago en personas.', en: 'Changes in markers such as SOX9 and type II collagen were observed in cultured human mesenchymal stem cells. The study did not measure cartilage regeneration in people.' },
    source: { name: 'Estudio de diferenciación celular / Cell differentiation study', url: 'https://pubmed.ncbi.nlm.nih.gov/37782646/' },
  },
  {
    ids: [59], level: 'human',
    mechanism: { es: 'El acetil octapéptido-3 se ha incluido en formulaciones cosméticas con un efecto propuesto sobre la contracción muscular superficial.', en: 'Acetyl octapeptide-3 has been included in cosmetic formulations with a proposed effect on superficial muscle contraction.' },
    findings: { es: 'El estudio evaluó un parche con varios ingredientes. Sus resultados no permiten atribuir el efecto al SNAP-8 por sí solo ni evaluar el material en vial.', en: 'The study evaluated a patch with several ingredients. Its results do not isolate the effect of SNAP-8 or evaluate vialed material.' },
    source: { name: 'Estudio de parche cosmético / Cosmetic patch study', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11291098/' },
  },
  {
    ids: [67], level: 'preclinical',
    mechanism: { es: 'El tripéptido KED se investiga por sus efectos sobre la expresión de marcadores del endotelio vascular.', en: 'The KED tripeptide is being investigated for effects on the expression of vascular endothelial markers.' },
    findings: { es: 'Un estudio examinó marcadores en modelos endoteliales asociados con aterosclerosis y reestenosis. Sus resultados no establecen utilidad clínica.', en: 'A study examined markers in endothelial models associated with atherosclerosis and restenosis. It does not establish clinical utility.' },
    source: { name: 'Kozlov et al. · Advances in Gerontology', url: 'https://pubmed.ncbi.nlm.nih.gov/28539025/' },
  },
  {
    ids: [26], level: 'label',
    mechanism: { es: 'La gonadorelina reproduce la señal de GnRH y estimula a la hipófisis para liberar LH y FSH.', en: 'Gonadorelin reproduces the GnRH signal and stimulates pituitary release of LH and FSH.' },
    findings: { es: 'El prospecto británico documenta una presentación diagnóstica específica para evaluar la respuesta de la hipófisis. La concentración del producto de referencia es distinta de la ficha del catálogo.', en: 'The U.K. prescribing information documents a specific diagnostic product that measures pituitary response. The reference product strength differs from the catalog entry.' },
    source: { name: 'Gonadorelin 100 micrograms · SmPC', url: 'https://www.medicines.org.uk/emc/product/4853/smpc' },
  },
  {
    ids: [57], level: 'human',
    mechanism: { es: 'Sermorelina es un análogo de GHRH que estimula la liberación de hormona del crecimiento por la hipófisis.', en: 'Sermorelin is a GHRH analog that stimulates the pituitary release of growth hormone.' },
    findings: { es: 'El grupo Geref documentó un aumento de la velocidad de crecimiento en niños con deficiencia de GH. La población estudiada era pediátrica y tenía un diagnóstico específico.', en: 'The Geref group documented improved growth velocity in children with GH deficiency. The study population was pediatric and had a specific diagnosis.' },
    source: { name: 'Geref International Study Group · JCEM', url: 'https://pubmed.ncbi.nlm.nih.gov/8772599/' },
  },
  {
    ids: [68], level: 'preclinical',
    mechanism: { es: 'Vilon se ha estudiado por efectos sobre el estado de la cromatina en células aisladas. Su diana clínica no está establecida.', en: 'Vilon has been studied for effects on chromatin state in isolated cells. Its clinical target is unestablished.' },
    findings: { es: 'Un estudio evaluó cambios de cromatina en linfocitos cultivados procedentes de personas mayores.', en: 'A study evaluated chromatin changes in cultured lymphocytes from older people.' },
    source: { name: 'Lezhava et al. · Biogerontology', url: 'https://doi.org/10.1023/B%3ABGEN.0000025070.90330.7f' },
  },
  {
    ids: [69], level: 'label',
    mechanism: { es: 'La tesamorelina y la ipamorelina se han estudiado por separado como estímulos de la liberación de GH.', en: 'Tesamorelin and ipamorelin have been studied separately as stimuli for GH release.' },
    findings: { es: 'El prospecto citado corresponde a tesamorelina como único principio activo. La mezcla de esta ficha sigue pendiente de evidencia específica.', en: 'The cited label covers tesamorelin as the sole active ingredient. Evidence specific to the blend in this entry remains pending.' },
    source: { name: 'DailyMed · Egrifta WR', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=839334d3-8c1d-4c26-9036-2ab524a6ea75' },
  },
  {
    ids: [72], level: 'human',
    mechanism: { es: 'Preparado de péptidos de timo bovino investigado por efectos inmunomoduladores. Su composición es una mezcla.', en: 'A bovine thymus peptide preparation investigated for immunomodulatory effects. Its composition is a mixture.' },
    findings: { es: 'La publicación examinó marcadores inmunes en un contexto clínico específico. Los resultados no se pueden transferir a un vial de origen desconocido.', en: 'The publication examined immune markers in a specific clinical setting. The results cannot be transferred to a vial of unknown origin.' },
    source: { name: 'Estudio de inmunomodulación / Immunomodulation study', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8365293/' },
  },
  {
    ids: [23], level: 'human',
    mechanism: { es: 'GHRP-2 estimula la secreción hipofisaria de hormona del crecimiento.', en: 'GHRP-2 stimulates pituitary secretion of growth hormone.' },
    findings: { es: 'Un estudio fisiológico en hombres sanos comparó la respuesta hormonal a estímulos secretagogos. El ensayo no evaluó crecimiento muscular ni rendimiento.', en: 'A physiological study in healthy men compared hormonal responses to secretagogue stimuli. It did not evaluate muscle growth or performance.' },
    source: { name: 'Estudio de secreción pulsátil / Pulsatile secretion study', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3652074/' },
  },
  {
    ids: [30], level: 'preclinical',
    mechanism: { es: 'Variante de IGF-1 con menor afinidad por proteínas de unión a IGF, utilizada en estudios de señalización y crecimiento.', en: 'An IGF-1 variant with lower affinity for IGF-binding proteins, used in signaling and growth studies.' },
    findings: { es: 'Un estudio en embriones bovinos cultivados comparó su efecto con IGF-1 sobre el desarrollo y la expresión génica.', en: 'A study in cultured bovine embryos compared its effects with IGF-1 on development and gene expression.' },
    source: { name: 'Estudio de señalización de IGF / IGF signaling study', url: 'https://pubmed.ncbi.nlm.nih.gov/11181549/' },
  },
  {
    ids: [36], level: 'preclinical',
    mechanism: { es: 'Se han investigado efectos de Livagen sobre procesos celulares. Su diana molecular clínica no está establecida.', en: 'Livagen has been investigated for effects on cellular processes. Its clinical molecular target is unestablished.' },
    findings: { es: 'Un estudio evaluó cambios en cromatina de linfocitos aislados de personas mayores. No midió resultados clínicos.', en: 'A study evaluated chromatin changes in lymphocytes isolated from older adults. It did not measure clinical outcomes.' },
    source: { name: 'Estudio de cromatina / Chromatin study', url: 'https://pubmed.ncbi.nlm.nih.gov/12533768/' },
  },
  {
    ids: [42], level: 'preclinical',
    mechanism: { es: 'NAD+ participa en reacciones de oxidación y reducción y actúa como sustrato de enzimas como las sirtuinas.', en: 'NAD+ participates in oxidation-reduction reactions and acts as a substrate for enzymes such as sirtuins.' },
    findings: { es: 'En laboratorio se demostró que la actividad desacetilasa de Sir2 depende de NAD+. El hallazgo explica una función bioquímica.', en: 'Laboratory experiments demonstrated that Sir2 deacetylase activity depends on NAD+. This explains a biochemical function.' },
    source: { name: 'Imai et al. · Nature', url: 'https://www.nature.com/articles/35001622' },
  },
  {
    ids: [45], level: 'preclinical',
    mechanism: { es: 'P021 se desarrolló a partir de estudios sobre el factor neurotrófico ciliar (CNTF).', en: 'P021 was developed from research on ciliary neurotrophic factor (CNTF).' },
    findings: { es: 'Un estudio en ratones transgénicos examinó cambios en las sinapsis y el desempeño cognitivo. Los hallazgos son del modelo animal.', en: 'A transgenic mouse study examined synaptic changes and cognitive performance. The findings are from the animal model.' },
    source: { name: 'Estudio de plasticidad sináptica / Synaptic plasticity study', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5488423/' },
  },
  {
    ids: [47], level: 'preclinical',
    mechanism: { es: 'Pinealon se estudió por su relación con el estrés oxidativo celular. No hay una diana clínica establecida en el estudio citado.', en: 'Pinealon was studied in relation to cellular oxidative stress. The cited study establishes no clinical target.' },
    findings: { es: 'Los autores evaluaron radicales libres y viabilidad celular en modelos de laboratorio.', en: 'The authors evaluated free radicals and cell viability in laboratory models.' },
    source: { name: 'Estudio de viabilidad celular / Cell viability study', url: 'https://pubmed.ncbi.nlm.nih.gov/21978084/' },
  },
  {
    ids: [62], level: 'preclinical',
    mechanism: { es: 'El producto analizado bajo el nombre TB-500 se identificó como un fragmento de timosina beta-4. Sus efectos no se pueden deducir de los de la proteína completa.', en: 'The product analyzed under the name TB-500 was identified as a thymosin beta-4 fragment. Its effects cannot be inferred from those of the full protein.' },
    findings: { es: 'El trabajo identificó y caracterizó químicamente el fragmento. No fue un estudio de recuperación de lesiones.', en: 'The work identified and chemically characterized the fragment. It was not an injury recovery study.' },
    source: { name: 'Estudio de identidad química / Chemical identity study', url: 'https://pubmed.ncbi.nlm.nih.gov/22962027/' },
  },
  {
    ids: [4], level: 'preclinical',
    mechanism: { es: 'Fragmento modificado de la hormona de crecimiento. La investigación inicial evaluó sus efectos sobre el metabolismo de grasas.', en: 'A modified growth hormone fragment. Early research evaluated its effects on fat metabolism.' },
    findings: { es: 'Un estudio en ratones obesos evaluó la oxidación de grasas y el peso. Estos resultados en animales no establecen una terapia para el control del peso.', en: 'A study in obese mice evaluated fat oxidation and weight. These animal findings do not establish a weight-management treatment.' },
    source: { name: 'Estudio del fragmento modificado / Modified fragment study', url: 'https://pubmed.ncbi.nlm.nih.gov/11673763/' },
  },
  {
    ids: [3], level: 'preclinical',
    mechanism: { es: 'Las células convierten el ribonucleósido AICAR en ZMP, un análogo de AMP que activa AMPK.', en: 'Cells convert AICAR ribonucleoside to ZMP, an AMP analog that activates AMPK.' },
    findings: { es: 'Un estudio de laboratorio comprobó la activación de AMPK en células intactas. El resultado describe una herramienta de investigación del metabolismo.', en: 'A laboratory study demonstrated AMPK activation in intact cells. It describes a tool for metabolic research.' },
    source: { name: 'Corton et al. · Biochemical Journal', url: 'https://pubmed.ncbi.nlm.nih.gov/7744080/' },
  },
  {
    ids: [5], level: 'human',
    mechanism: { es: 'Derivado de la eritropoyetina diseñado para investigar la señalización de reparación tisular.', en: 'An erythropoietin derivative designed to study tissue-repair signaling.' },
    findings: { es: 'Un ensayo piloto aleatorizado evaluó síntomas de neuropatía de fibras pequeñas en personas con sarcoidosis. Su tamaño y población limitan la generalización.', en: 'A randomized pilot trial evaluated small-fiber neuropathy symptoms in people with sarcoidosis. Its size and population limit generalization.' },
    source: { name: 'Heij et al. · Molecular Medicine', url: 'https://pubmed.ncbi.nlm.nih.gov/23168581/' },
  },
  {
    ids: [6], level: 'preclinical',
    mechanism: { es: 'En modelos experimentales, BPC-157 se asoció con la activación y el aumento de expresión del receptor VEGFR2.', en: 'In experimental models, BPC-157 was associated with VEGFR2 activation and increased expression.' },
    findings: { es: 'El estudio evaluó angiogénesis en modelos de laboratorio. No establece eficacia para lesiones en personas.', en: 'The study evaluated angiogenesis in laboratory models. It does not establish efficacy for human injuries.' },
    source: { name: 'Hsieh et al. · Journal of Molecular Medicine', url: 'https://pubmed.ncbi.nlm.nih.gov/27847966/' },
  },
  {
    ids: [7], level: 'preclinical',
    mechanism: { es: 'El mecanismo neuroprotector propuesto sigue en investigación.', en: 'The proposed neuroprotective mechanism remains under investigation.' },
    findings: { es: 'Un estudio en ratas evaluó la recuperación tras una lesión experimental de la médula espinal. No establece utilidad clínica en personas.', en: 'A rat study evaluated recovery after experimental spinal cord injury. It does not establish clinical utility in people.' },
    source: { name: 'Estudio de lesión medular / Spinal cord injury study', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9164058/' },
  },
  {
    ids: [8], level: 'human',
    mechanism: { es: 'Análogo de amilina de acción prolongada. La señalización de amilina participa en el control de la saciedad.', en: 'A long-acting amylin analog. Amylin signaling helps regulate satiety.' },
    findings: { es: 'Un ensayo aleatorizado de fase 2 en adultos con sobrepeso u obesidad observó una mayor reducción de peso que con placebo en los grupos de cagrilintida.', en: 'A randomized phase 2 trial in adults with overweight or obesity found greater weight reduction in the cagrilintide groups than with placebo.' },
    source: { name: 'Lau et al. · The Lancet', url: 'https://discovery.ucl.ac.uk/id/eprint/10155031/' },
  },
  {
    ids: [11, 12], level: 'human',
    mechanism: { es: 'Mezcla de péptidos de origen porcino con actividad neurotrófica propuesta. No tiene un único principio activo peptídico definido.', en: 'A porcine-derived peptide mixture with proposed neurotrophic activity. It has no single defined active peptide.' },
    findings: { es: 'El ensayo CASTA comparó el preparado con placebo tras un ictus isquémico agudo. No encontró una diferencia significativa en el criterio principal combinado.', en: 'CASTA compared the preparation with placebo after acute ischemic stroke. It found no significant difference in the combined primary outcome.' },
    source: { name: 'CASTA · Stroke', url: 'https://pubmed.ncbi.nlm.nih.gov/22282884/' },
  },
  {
    ids: [14], level: 'human',
    mechanism: { es: 'Análogo de GHRH de acción prolongada, diseñado para estimular la liberación de GH.', en: 'A long-acting GHRH analog designed to stimulate GH release.' },
    findings: { es: 'En ensayos en adultos sanos se observaron aumentos sostenidos de GH e IGF-1. El estudio midió respuestas hormonales, sin establecer un beneficio deportivo.', en: 'Trials in healthy adults observed sustained increases in GH and IGF-1. They measured hormone responses without establishing an athletic benefit.' },
    source: { name: 'Teichman et al. · JCEM', url: 'https://pubmed.ncbi.nlm.nih.gov/16352683/' },
  },
  {
    ids: [15], level: 'regulatory',
    mechanism: { es: 'Las formas sin DAC se describen como análogos de GHRH. La modificación DAC cambia la duración de la exposición.', en: 'Forms without DAC are described as GHRH analogs. The DAC modification changes how long exposure lasts.' },
    findings: { es: 'La revisión técnica de la FDA evalúa las variantes por separado. Los ensayos de la forma con DAC no validan la variante sin DAC.', en: 'The FDA technical review evaluates the variants separately. Trials of the DAC form do not validate the form without DAC.' },
    source: { name: 'FDA · PCAC briefing', url: 'https://www.fda.gov/media/183819/download' },
  },
  {
    ids: [19], level: 'human',
    mechanism: { es: 'Péptido estudiado por sus posibles efectos sobre el sueño. Su nombre histórico no describe por sí solo un mecanismo establecido.', en: 'A peptide studied for possible effects on sleep. Its historical name alone does not establish a mechanism.' },
    findings: { es: 'Un estudio temprano evaluó cambios en registros del sueño. La evidencia de ese estudio no establece un tratamiento del insomnio.', en: 'An early study evaluated changes in sleep recordings. Its evidence does not establish an insomnia treatment.' },
    source: { name: 'Estudio de sueño / Sleep study', url: 'https://pubmed.ncbi.nlm.nih.gov/6895513/' },
  },
  {
    ids: [21], level: 'preclinical',
    mechanism: { es: 'FOXO4-DRI se diseñó para interferir con la interacción entre FOXO4 y p53 en células senescentes.', en: 'FOXO4-DRI was designed to disrupt the interaction between FOXO4 and p53 in senescent cells.' },
    findings: { es: 'Se investigó la eliminación selectiva de células senescentes en cultivos y modelos murinos. El trabajo no establece eficacia antienvejecimiento en personas.', en: 'Researchers investigated selective removal of senescent cells in cultures and mouse models. The work does not establish anti-aging efficacy in humans.' },
    source: { name: 'Baar et al. · Cell', url: 'https://repub.eur.nl/pub/98786' },
  },
  {
    ids: [24], level: 'human',
    mechanism: { es: 'Secretagogo de hormona del crecimiento estudiado por su acción sobre la liberación de GH.', en: 'A growth hormone secretagogue studied for its effect on GH release.' },
    findings: { es: 'Un estudio fisiológico evaluó la respuesta de GH cuando se investigó junto con GHRH. Midió secreción hormonal, no beneficios terapéuticos de la combinación.', en: 'A physiological study evaluated GH response when studied with GHRH. It measured hormone secretion, not therapeutic benefits of the combination.' },
    source: { name: 'Estudio de secreción de GH / GH secretion study', url: 'https://pubmed.ncbi.nlm.nih.gov/8473389/' },
  },
  {
    ids: [25], level: 'preclinical',
    mechanism: { es: 'El glutatión reducido dona equivalentes reductores a enzimas como la glutatión peroxidasa, que metaboliza peróxidos.', en: 'Reduced glutathione provides reducing equivalents to enzymes such as glutathione peroxidase, which metabolizes peroxides.' },
    findings: { es: 'Se caracterizó el metabolismo enzimático del glutatión en glóbulos rojos humanos aislados. Es evidencia de función celular.', en: 'Glutathione enzyme metabolism was characterized in isolated human red blood cells. This is evidence of cellular function.' },
    source: { name: 'Estudio de eritrocitos / Erythrocyte study', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1187513/' },
  },
  {
    ids: [28], level: 'label',
    mechanism: { es: 'La somatropina activa el receptor de GH e influye en la producción de IGF-1 y el crecimiento tisular.', en: 'Somatropin activates the GH receptor and affects IGF-1 production and tissue growth.' },
    findings: { es: 'El prospecto de Genotropin describe indicaciones específicas de crecimiento y reemplazo hormonal para sus propias presentaciones.', en: 'The Genotropin label describes specific growth and hormone replacement indications for its own formulations.' },
    source: { name: 'DailyMed · Genotropin', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ffebf88b-d257-4542-9808-74d9b7167765' },
  },
  {
    ids: [18], level: 'retracted',
    mechanism: { es: 'La acción propuesta sobre HGF y c-Met queda sin confirmar en esta ficha.', en: 'The proposed action on HGF and c-Met remains unconfirmed in this profile.' },
    findings: { es: 'La revista retiró el estudio de 2014 sobre sinapsis y memoria. Sus resultados no sustentan afirmaciones clínicas sobre Dihexa.', en: 'The journal retracted the 2014 study on synapses and memory. Its findings do not support clinical claims about Dihexa.' },
    source: { name: 'Aviso de retractación / Retraction notice · JPET', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13095468/' },
  },
  {
    ids: [20], level: 'preclinical',
    mechanism: { es: 'El tetrapéptido Epitalon se ha estudiado por su relación con el mantenimiento de telómeros.', en: 'The tetrapeptide Epitalon has been studied in relation to telomere maintenance.' },
    findings: { es: 'En líneas celulares humanas se observaron cambios en la longitud telomérica, con respuestas distintas según la línea celular. Un cultivo no mide longevidad en personas.', en: 'Researchers observed changes in telomere length in human cell lines, with responses varying by cell line. Cell cultures do not measure human longevity.' },
    source: { name: 'Estudio de telómeros / Telomere study', url: 'https://pubmed.ncbi.nlm.nih.gov/40908429/' },
  },
  {
    ids: [22], level: 'preclinical',
    mechanism: { es: 'GHK se une al cobre y forma un complejo investigado en la regulación de la matriz extracelular.', en: 'GHK binds copper, forming a complex studied in extracellular-matrix regulation.' },
    findings: { es: 'El complejo aumentó la síntesis de colágeno en cultivos de fibroblastos. Este experimento no evalúa tratamientos inyectables.', en: 'The complex increased collagen synthesis in fibroblast cultures. This experiment did not evaluate injectable treatments.' },
    source: { name: 'Maquart et al. · FEBS Letters', url: 'https://pubmed.ncbi.nlm.nih.gov/3169264/' },
  },
  {
    ids: [27], level: 'label',
    mechanism: { es: 'La hCG tiene actividad similar a LH y estimula receptores gonadales de LH/hCG.', en: 'hCG has LH-like activity and stimulates gonadal LH/hCG receptors.' },
    findings: { es: 'El prospecto estadounidense de Pregnyl describe indicaciones endocrinas y reproductivas para su propia formulación.', en: 'The U.S. Pregnyl label describes endocrine and reproductive indications for its specific formulation.' },
    source: { name: 'DailyMed · Pregnyl', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1e94155f-19be-4944-b197-be4edbb4faf9' },
  },
  {
    ids: [29], level: 'label',
    mechanism: { es: 'La menotropina aporta actividad de FSH y LH. La actividad FSH estimula el desarrollo folicular.', en: 'Menotrophin provides FSH and LH activity. FSH activity promotes follicular development.' },
    findings: { es: 'El prospecto de Menopur 75 UI describe su uso en reproducción asistida y el seguimiento individual de la respuesta ovárica.', en: 'The Menopur 75 IU product information describes use in assisted reproduction and individualized monitoring of ovarian response.' },
    source: { name: 'Menopur 75 IU · SmPC', url: 'https://www.medicines.org.uk/emc/product/1294/smpc' },
  },
  {
    ids: [31], level: 'preclinical',
    mechanism: { es: 'La ipamorelina es un secretagogo de GH estudiado por su selectividad hormonal en modelos experimentales.', en: 'Ipamorelin is a GH secretagogue studied for hormone selectivity in experimental models.' },
    findings: { es: 'El artículo original estudió la liberación de GH en modelos animales. Su alcance no establece seguridad o eficacia para usos deportivos.', en: 'The original paper studied GH release in animal models. It does not establish safety or efficacy for athletic uses.' },
    source: { name: 'Raun et al. · European Journal of Endocrinology', url: 'https://pubmed.ncbi.nlm.nih.gov/9849822/' },
  },
  {
    ids: [32], level: 'human',
    mechanism: { es: 'La kisspeptina activa KISS1R, lo que estimula la señalización de GnRH y la liberación de gonadotropinas.', en: 'Kisspeptin activates KISS1R, stimulating GnRH signaling and gonadotropin release.' },
    findings: { es: 'Un estudio fisiológico con kisspeptina-54 en hombres sanos observó un aumento de LH. Sus resultados corresponden a esa isoforma y población.', en: 'A physiological study of kisspeptin-54 in healthy men found increased LH. Its results apply to that isoform and population.' },
    source: { name: 'Dhillo et al. · JCEM', url: 'https://pubmed.ncbi.nlm.nih.gov/16174713/' },
  },
  {
    ids: [34], level: 'preclinical',
    mechanism: { es: 'El tripéptido KPV puede ingresar en células intestinales a través del transportador PepT1.', en: 'The KPV tripeptide can enter intestinal cells through the PepT1 transporter.' },
    findings: { es: 'El estudio detectó cambios en señalización inflamatoria en células y efectos en modelos murinos de colitis.', en: 'The study found changes in inflammatory signaling in cells and effects in mouse models of colitis.' },
    source: { name: 'Dalmasso et al. · Gastroenterology', url: 'https://pubmed.ncbi.nlm.nih.gov/18061177/' },
  },
  {
    ids: [35], level: 'label',
    mechanism: { es: 'La levocarnitina participa en el transporte mitocondrial de ácidos grasos de cadena larga para su oxidación.', en: 'Levocarnitine helps transport long-chain fatty acids into mitochondria for oxidation.' },
    findings: { es: 'El prospecto estadounidense de Carnitor describe el uso de sus formulaciones en deficiencias específicas de carnitina.', en: 'The U.S. Carnitor label describes use of its formulations for specific carnitine deficiencies.' },
    source: { name: 'FDA · Carnitor', url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2018/018948s028%2C019257s014lbl.pdf' },
  },
  {
    ids: [37], level: 'human',
    mechanism: { es: 'Catelicidina humana que participa en las defensas innatas y la señalización de reparación de tejidos.', en: 'A human cathelicidin involved in innate defenses and tissue-repair signaling.' },
    findings: { es: 'Un ensayo aleatorizado evaluó una preparación tópica en úlceras venosas de pierna. El resultado principal no mostró una diferencia significativa en la población total.', en: 'A randomized trial evaluated a topical preparation for venous leg ulcers. The primary outcome showed no significant difference in the full population.' },
    source: { name: 'Mahlapuu et al. · Wound Repair and Regeneration', url: 'https://pubmed.ncbi.nlm.nih.gov/34687253/' },
  },
  {
    ids: [38], level: 'human',
    mechanism: { es: 'Agonista de los receptores de GLP-1 y glucagón, vías que intervienen en el apetito y el metabolismo energético.', en: 'A GLP-1 and glucagon receptor agonist. These pathways are involved in appetite and energy metabolism.' },
    findings: { es: 'Un ensayo aleatorizado en adultos chinos con sobrepeso u obesidad encontró una mayor reducción del peso con mazdutida que con placebo.', en: 'A randomized trial in Chinese adults with overweight or obesity found greater weight reduction with mazdutide than with placebo.' },
    source: { name: 'GLORY-1 · NEJM', url: 'https://www.nejm.org/doi/full/10.1056/NEJMoa2411528' },
  },
  {
    ids: [39], level: 'human',
    mechanism: { es: 'Análogo cíclico de alfa-MSH que activa la señalización de melanocortinas.', en: 'A cyclic alpha-MSH analog that activates melanocortin signaling.' },
    findings: { es: 'Un ensayo piloto de fase 1 observó pigmentación y efectos adversos. Su tamaño no permite establecer seguridad para uso cosmético.', en: 'A phase 1 pilot study observed pigmentation and adverse effects. Its size does not establish safety for cosmetic use.' },
    source: { name: 'Dorr et al. · Life Sciences', url: 'https://pubmed.ncbi.nlm.nih.gov/8637402/' },
  },
  {
    ids: [41], level: 'preclinical',
    mechanism: { es: 'Péptido de origen mitocondrial vinculado en laboratorio al metabolismo de folatos, al AICAR y a la señalización de AMPK.', en: 'A mitochondrial-derived peptide linked in laboratory studies to folate metabolism, AICAR, and AMPK signaling.' },
    findings: { es: 'El estudio combinó cultivos celulares y ratones para evaluar la homeostasis metabólica y la sensibilidad a la insulina.', en: 'The study used cell cultures and mice to evaluate metabolic homeostasis and insulin sensitivity.' },
    source: { name: 'Lee et al. · Cell Metabolism', url: 'https://doi.org/10.1016/j.cmet.2015.02.009' },
  },
  {
    ids: [40], level: 'preclinical',
    mechanism: { es: 'MGF se asocia con una variante de procesamiento del ARN del gen IGF1 en músculo.', en: 'MGF is associated with an alternative RNA splice form of the IGF1 gene in muscle.' },
    findings: { es: 'Un estudio de músculo de roedores encontró cambios de expresión tras daño local. La expresión natural de la variante no valida el material comercial de un vial.', en: 'A rodent muscle study found changes in expression after local damage. Natural expression of the variant does not validate commercially vialed material.' },
    source: { name: 'Estudio de IGF-1 en músculo / Muscle IGF-1 study', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2342958/' },
  },
  {
    ids: [44], level: 'label',
    mechanism: { es: 'La oxitocina activa sus receptores en el músculo liso uterino y favorece la contracción.', en: 'Oxytocin activates its receptors in uterine smooth muscle and promotes contraction.' },
    findings: { es: 'El prospecto de Pitocin describe usos obstétricos de su formulación y la necesidad de supervisión y monitorización clínicas.', en: 'The Pitocin label describes obstetric uses of its formulation and the need for clinical supervision and monitoring.' },
    source: { name: 'DailyMed · Pitocin', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=969d5b35-0add-4c23-9605-6a5b6ab65c95' },
  },
  {
    ids: [46], level: 'preclinical',
    mechanism: { es: 'Análogo corto de espadina estudiado por inhibir el canal de potasio TREK-1.', en: 'A shortened spadin analog studied for inhibition of the TREK-1 potassium channel.' },
    findings: { es: 'Se evaluaron corrientes del canal y respuestas conductuales en animales. Estos experimentos no establecen un tratamiento para la depresión.', en: 'Researchers measured channel currents and behavioral responses in animals. These experiments do not establish a treatment for depression.' },
    source: { name: 'Análogos de espadina / Spadin analogs study', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5601071/' },
  },
  {
    ids: [48], level: 'preclinical',
    mechanism: { es: 'En modelos celulares se ha estudiado la unión de PNC-27 a HDM2 asociado a membrana y la formación de poros.', en: 'Cell models have been used to study PNC-27 binding to membrane-associated HDM2 and pore formation.' },
    findings: { es: 'El estudio observó lisis en células tumorales en laboratorio. El efecto celular no demuestra utilidad clínica contra el cáncer.', en: 'The study observed tumor-cell lysis in the laboratory. The cellular effect does not demonstrate clinical utility against cancer.' },
    source: { name: 'Sarafraz-Yazdi et al. · PNAS', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2836618/' },
  },
  {
    ids: [50], level: 'label',
    mechanism: { es: 'La bremelanotida activa receptores de melanocortina. El mecanismo exacto del efecto sobre el deseo sexual es incierto.', en: 'Bremelanotide activates melanocortin receptors. Its exact mechanism of effect on sexual desire remains uncertain.' },
    findings: { es: 'El prospecto estadounidense de Vyleesi corresponde a un autoinyector y una indicación concreta de deseo sexual hipoactivo en mujeres premenopáusicas.', en: 'The U.S. Vyleesi label covers an autoinjector and a specific indication for hypoactive sexual desire disorder in premenopausal women.' },
    source: { name: 'DailyMed · Vyleesi', url: 'https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=f1d0c1b5-2f39-4bad-a6a4-0066e3ad5dcf' },
  },
  {
    ids: [51], level: 'human',
    mechanism: { es: 'Activa simultáneamente los receptores de GIP, GLP-1 y glucagón.', en: 'It activates GIP, GLP-1, and glucagon receptors.' },
    findings: { es: 'En un ensayo aleatorizado de fase 3 en adultos con obesidad sin diabetes, la retatrutida produjo una mayor reducción de peso que placebo.', en: 'In a randomized phase 3 trial in adults with obesity without diabetes, retatrutide produced greater weight reduction than placebo.' },
    source: { name: 'TRIUMPH-1 · NEJM', url: 'https://www.nejm.org/doi/full/10.1056/NEJMoa2604169' },
  },
  {
    ids: [54], level: 'human',
    mechanism: { es: 'La semaglutida activa el receptor GLP-1, que participa en la saciedad y en el control de glucosa.', en: 'Semaglutide activates the GLP-1 receptor, which contributes to satiety and glucose regulation.' },
    findings: { es: 'En STEP 1, adultos con sobrepeso u obesidad sin diabetes perdieron más peso con la formulación estudiada junto a una intervención de estilo de vida que con placebo.', en: 'In STEP 1, adults with overweight or obesity without diabetes lost more weight with the studied formulation plus a lifestyle intervention than with placebo.' },
    source: { name: 'STEP 1 · NEJM', url: 'https://doi.org/10.1056/NEJMoa2032183' },
    productLabel: { name: 'Wegovy · DailyMed', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ee06186f-2aa3-4990-a760-757579d8f77b' },
  },
  {
    ids: [52, 53], level: 'human',
    mechanism: { es: 'Péptido sintético relacionado con la tuftsina. El mecanismo clínico propuesto para modular la ansiedad sigue en investigación.', en: 'A synthetic peptide related to tuftsin. Its proposed clinical mechanism of anxiety modulation remains under investigation.' },
    findings: { es: 'Un estudio comparativo evaluó síntomas en personas con ansiedad generalizada o neurastenia. Su diseño limita la generalización a otras poblaciones.', en: 'A comparative study assessed symptoms in people with generalized anxiety or neurasthenia. Its design limits generalization to other populations.' },
    source: { name: 'Estudio clínico de Selank / Selank clinical study', url: 'https://pubmed.ncbi.nlm.nih.gov/18454096/' },
  },
  {
    ids: [55, 56], level: 'preclinical',
    mechanism: { es: 'Análogo de un fragmento de ACTH estudiado por efectos sobre proteínas relacionadas con plasticidad neuronal.', en: 'An ACTH-fragment analog studied for effects on proteins involved in neural plasticity.' },
    findings: { es: 'En ratas, un estudio observó un aumento de BDNF en el prosencéfalo basal. La medición no demuestra mejora cognitiva en personas.', en: 'A rat study found increased BDNF in the basal forebrain. The measurement does not demonstrate cognitive improvement in people.' },
    source: { name: 'Estudio de BDNF / BDNF study', url: 'https://pubmed.ncbi.nlm.nih.gov/16635254/' },
  },
  {
    ids: [61], level: 'human',
    mechanism: { es: 'Agonista dual de los receptores de glucagón y GLP-1.', en: 'A dual agonist of the glucagon and GLP-1 receptors.' },
    findings: { es: 'Un ensayo aleatorizado de fase 3 evaluó el cambio de peso en adultos con obesidad y observó una reducción mayor que con placebo.', en: 'A randomized phase 3 trial evaluated weight change in adults with obesity and found a larger reduction than with placebo.' },
    source: { name: 'SYNCHRONIZE-1 · NEJM', url: 'https://www.nejm.org/doi/full/10.1056/NEJMoa2600751' },
  },
  {
    ids: [58], level: 'preclinical',
    mechanism: { es: 'Molécula pequeña que activa los receptores relacionados con el receptor de estrógeno ERRα, ERRβ y ERRγ.', en: 'A small molecule that activates the estrogen-related receptors ERRα, ERRβ, and ERRγ.' },
    findings: { es: 'En ratones se observaron cambios de expresión génica y capacidad de ejercicio. No se evaluó rendimiento en personas.', en: 'Changes in gene expression and exercise capacity were observed in mice. Human athletic performance was not evaluated.' },
    source: { name: 'Billon et al. · ACS Chemical Biology', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11584170/' },
  },
  {
    ids: [63], level: 'human',
    mechanism: { es: 'La tesamorelina es un análogo de GHRH que estimula la liberación hipofisaria de GH.', en: 'Tesamorelin is a GHRH analog that stimulates pituitary GH release.' },
    findings: { es: 'Un ensayo en personas con VIH y enfermedad hepática grasa observó una reducción de la grasa hepática frente a placebo. El resultado corresponde a la población estudiada.', en: 'A trial in people with HIV and fatty liver disease found reduced liver fat versus placebo. The result pertains to the population studied.' },
    source: { name: 'Stanley et al. · The Lancet HIV', url: 'https://pubmed.ncbi.nlm.nih.gov/31611038/' },
    productLabel: { name: 'Egrifta WR · DailyMed', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=839334d3-8c1d-4c26-9036-2ab524a6ea75' },
  },
  {
    ids: [66], level: 'human',
    mechanism: { es: 'La tirzepatida activa los receptores de GIP y GLP-1, involucrados en la regulación de la glucosa y el apetito.', en: 'Tirzepatide activates GIP and GLP-1 receptors, which are involved in regulating glucose and appetite.' },
    findings: { es: 'En SURMOUNT-1, adultos con obesidad o sobrepeso sin diabetes perdieron más peso con el medicamento estudiado que con placebo.', en: 'In SURMOUNT-1, adults with obesity or overweight without diabetes lost more weight with the studied drug than with placebo.' },
    source: { name: 'SURMOUNT-1 · NEJM', url: 'https://doi.org/10.1056/NEJMoa2206038' },
    productLabel: { name: 'Zepbound · DailyMed', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=487cd7e7-434c-4925-99fa-aa80b1cc776b' },
  },
  {
    ids: [65], level: 'human',
    mechanism: { es: 'Inmunomodulador peptídico investigado por posibles efectos sobre la respuesta inmune.', en: 'A peptide immunomodulator investigated for possible effects on the immune response.' },
    findings: { es: 'El ensayo fase 3 TESTS en pacientes con sepsis no demostró una reducción significativa de la mortalidad a 28 días frente a placebo.', en: 'The phase 3 TESTS trial in patients with sepsis did not demonstrate a significant reduction in 28-day mortality versus placebo.' },
    source: { name: 'TESTS · BMJ', url: 'https://www.bmj.com/content/388/bmj-2024-082583' },
  },
  {
    ids: [70], level: 'label',
    mechanism: { es: 'La elamipretida se une a cardiolipina en la membrana mitocondrial interna.', en: 'Elamipretide binds cardiolipin in the inner mitochondrial membrane.' },
    findings: { es: 'La autorización acelerada estadounidense de Forzinity corresponde a una indicación concreta de síndrome de Barth. Los datos regulatorios se refieren al producto autorizado.', en: 'U.S. accelerated approval of Forzinity covers a specific indication in Barth syndrome. The regulatory data concern the approved product.' },
    source: { name: 'FDA · Forzinity Drug Trials Snapshot', url: 'https://www.fda.gov/drugs/drug-trials-snapshots/drug-trials-snapshots-forzinity' },
  },
  {
    ids: [73], level: 'preclinical',
    mechanism: { es: 'El péptido intestinal vasoactivo activa receptores VPAC y puede aumentar el AMPc intracelular.', en: 'Vasoactive intestinal peptide activates VPAC receptors and can increase intracellular cAMP.' },
    findings: { es: 'En células de músculo liso vascular de rata se caracterizó una respuesta al VIP. El estudio examinó señalización celular.', en: 'Researchers characterized a response to VIP in rat vascular smooth muscle cells. The study examined cellular signaling.' },
    source: { name: 'Estudio vascular / Vascular study', url: 'https://pubmed.ncbi.nlm.nih.gov/3000363/' },
  },
  {
    ids: [71], level: 'preclinical',
    mechanism: { es: 'La hexarelina es un secretagogo sintético de hormona del crecimiento.', en: 'Hexarelin is a synthetic growth hormone secretagogue.' },
    findings: { es: 'Un estudio en ratas de edad avanzada observó una respuesta de GH sin un aumento correspondiente de IGF-1.', en: 'A study in aged rats observed a GH response without a corresponding IGF-1 increase.' },
    source: { name: 'Estudio de GH e IGF-1 / GH and IGF-1 study', url: 'https://pubmed.ncbi.nlm.nih.gov/10407366/' },
  },
];

export const REVIEWED_RESEARCH: ReadonlyMap<number, ReviewedResearch> = new Map(
  profiles.flatMap(({ ids, ...profile }) => ids.map(id => [id, profile] as const)),
);

// Identifiers and blend composition reported in the supplied PeptideosHealth workbook.
export const WORKBOOK_IDENTIFIERS: Partial<Record<number, string>> = {
  13: 'EDG', 16: 'AEDP', 17: 'EDP', 43: 'EDL', 64: 'KEDG',
};

export const WORKBOOK_NOTES: Partial<Record<number, LocalizedText>> = {
  2: {
    es: 'El catálogo describe Adamax como un derivado de Semax modificado con adamantano. La identidad de la formulación y sus efectos requieren respaldo específico.',
    en: 'The catalog describes Adamax as an adamantane-modified Semax derivative. The formulation identity and its effects still require specific supporting evidence.',
  },
  33: {
    es: 'El catálogo describe KLOW como una mezcla de GHK-Cu, TB-500, BPC-157 y KPV. La evidencia individual de esos ingredientes no establece la seguridad ni la eficacia de la mezcla.',
    en: 'The catalog describes KLOW as a blend of GHK-Cu, TB-500, BPC-157, and KPV. Evidence about the individual ingredients does not establish safety or efficacy of the blend.',
  },
  49: {
    es: 'El catálogo asocia este biorregulador con la investigación prostática. Falta confirmar que los estudios disponibles correspondan al compuesto y al producto de esta ficha.',
    en: 'The catalog associates this bioregulator with prostate research. Available studies still need to be matched to the compound and product in this entry.',
  },
  60: {
    es: 'El catálogo identifica esta ficha por el tramo 176–191 de la hormona de crecimiento humana. La equivalencia con el fragmento modificado AOD-9604 requiere confirmación antes de aplicar estudios de esa otra formulación.',
    en: 'The catalog identifies this entry by residues 176–191 of human growth hormone. Equivalence with the modified fragment AOD-9604 requires confirmation before applying studies of that other formulation.',
  },
};

export const FDA_COMPOUNDING_SOURCE = 'https://www.fda.gov/drugs/human-drug-compounding/certain-bulk-drug-substances-use-compounding-may-present-significant-safety-risks';
export const FDA_COMPOUNDING_NAMES: Partial<Record<number, string>> = {
  4: 'AOD-9604',
  6: 'BPC-157',
  7: 'BPC-157',
  14: 'CJC-1295',
  15: 'CJC-1295',
  19: 'Emideltide (DSIP)',
  20: 'Epitalon',
  22: 'GHK-Cu',
  23: 'GHRP-2',
  24: 'GHRP-6',
  31: 'Ipamorelin acetate',
  34: 'KPV',
  37: 'Cathelicidin LL-37',
  39: 'Melanotan II',
  41: 'MOTS-C',
  53: 'Selank acetate',
  56: 'Semax',
  62: 'Thymosin beta-4 fragment (TB-500)',
  69: 'Ipamorelin acetate',
};
