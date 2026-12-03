export const REFERENCE_URL = 'https://peptide-planner-hub.lovable.app';

export const REFERENCE_STACKS = [
  { name: 'The Wolverine', group: ['Recuperación', 'Recovery'], entries: [6, 62], other: [] },
  { name: 'Metabolic Reset', group: ['Adelgazamiento', 'Weight management'], entries: [66, 41], other: [] },
  { name: 'Neuro Boost', group: ['Cognición', 'Cognition'], entries: [53, 56], other: [] },
  { name: 'Fountain of Youth', group: ['Longevidad', 'Longevity'], entries: [22, 20], other: [] },
  { name: 'GH Optimizer', group: ['Rendimiento', 'Performance'], entries: [15, 31], other: [] },
  { name: 'Iron Shield', group: ['Inmunidad', 'Immunity'], entries: [65], other: [] },
  { name: 'Gut Restore', group: ['Recuperación', 'Recovery'], entries: [6, 34], other: [] },
  { name: 'Anabolic Edge', group: ['Rendimiento', 'Performance'], entries: [30], other: ['PEG-MGF'] },
  { name: 'Bioregulator Protocol', group: ['Longevidad', 'Longevity'], entries: [47, 68], other: [] },
  { name: 'Bronze Shield', group: ['Estética', 'Aesthetics'], entries: [39], other: [] }
] as const;

export const GUIDE_GROUPS = [
  ['Fundamentos', 'Fundamentals'],
  ['Presentaciones', 'Product formats'],
  ['Evidencia', 'Evidence'],
  ['Seguridad', 'Safety']
] as const;

export type GuideSection = {
  heading: readonly [string, string];
  text: readonly [string, string];
};

export type LearnGuide = {
  group: number;
  readMinutes: number;
  title: readonly [string, string];
  body: readonly [string, string];
  sections: readonly GuideSection[];
  keyTakeaways: readonly (readonly [string, string])[];
};

export const GUIDES: readonly LearnGuide[] = [
  {
    group: 0,
    readMinutes: 4,
    title: ['Qué es un péptido', 'What is a peptide?'],
    body: [
      'Un péptido es una cadena corta de aminoácidos. La longitud y la secuencia ayudan a identificarlo. Para interpretar una ficha, empieza por el nombre del compuesto exacto y su presentación.',
      'A peptide is a short chain of amino acids. Length and sequence help identify it. Start with the exact compound name and product format when reading a reference entry.'
    ],
    sections: [
      {
        heading: ['Estructura y tamaño', 'Structure and size'],
        text: [
          'Los péptidos están formados por aminoácidos unidos mediante enlaces peptídicos. A diferencia de las proteínas completas (que suelen superar los 50 aminoácidos y adoptar plegamientos complejos), muchos péptidos tienen entre 2 y 40 aminoácidos, lo que determina cómo interactúan con receptores celulares específicos.',
          'Peptides are made of amino acids linked by peptide bonds. Unlike full proteins (which typically exceed 50 amino acids and fold into complex structures), many peptides have between 2 and 40 amino acids, which shapes how they interact with specific cellular receptors.'
        ]
      },
      {
        heading: ['Endógenos vs. análogos sintéticos', 'Endogenous vs. synthetic analogs'],
        text: [
          'El cuerpo produce péptidos de forma natural (como hormonas, neuropéptidos y señales inmunitarias). En investigación y farmacología también se diseñan análogos sintéticos modificados para cambiar su estabilidad, vida media o afinidad por un receptor concreto.',
          'The body naturally produces peptides (such as hormones, neuropeptides, and immune signals). In research and pharmacology, synthetic analogs are also designed to modify stability, half-life, or affinity for a specific receptor.'
        ]
      },
      {
        heading: ['Cómo leer una ficha del catálogo', 'How to read a catalog entry'],
        text: [
          'Verifica siempre el nombre exacto (por ejemplo, distinguir variantes con o sin DAC, o fragmentos específicos), la categoría temática, las presentaciones listadas y el estado de revisión clínica antes de sacar conclusiones.',
          'Always verify the exact compound name (for example, distinguishing variants with or without DAC, or specific fragments), the thematic category, listed product formats, and clinical review status before drawing conclusions.'
        ]
      }
    ],
    keyTakeaways: [
      ['Un cambio pequeño en la secuencia o en un grupo químico puede cambiar por completo la vida media y el perfil de un compuesto.', 'A small change in sequence or chemical group can completely alter a compound’s half-life and profile.'],
      ['No todos los compuestos agrupados en una biblioteca son péptidos clásicos; algunos son moléculas pequeñas o coenzimas (como NAD+ o 5-Amino-1MQ).', 'Not every compound in a library is a classic peptide; some are small molecules or coenzymes (such as NAD+ or 5-Amino-1MQ).'],
      ['Empieza siempre confirmando el nombre completo, la unidad de medida y la evidencia disponible en humanos.', 'Always start by confirming the full name, measurement unit, and available human evidence.']
    ]
  },
  {
    group: 0,
    readMinutes: 4,
    title: ['Mitocondrias y equilibrio redox', 'Mitochondria and redox balance'],
    body: [
      'Las reacciones de oxidación y reducción participan en la producción celular de energía. Los resultados en células o animales ayudan a formular hipótesis que luego pueden estudiarse en humanos.',
      'Oxidation and reduction reactions contribute to cellular energy production. Findings in cells or animals can support hypotheses for later human studies.'
    ],
    sections: [
      {
        heading: ['Producción de energía y estrés oxidativo', 'Energy production and oxidative stress'],
        text: [
          'Las mitocondrias convierten nutrientes en ATP mediante la cadena de transporte de electrones. En este proceso se generan especies reactivas de oxígeno (ROS): en niveles moderados actúan como señales celulares, pero en exceso contribuyen al estrés oxidativo.',
          'Mitochondria convert nutrients into ATP through the electron transport chain. Reactive oxygen species (ROS) are generated along the way: at moderate levels they act as cellular signals, while excess levels contribute to oxidative stress.'
        ]
      },
      {
        heading: ['Papel de cofactores y péptidos mitocondriales', 'Role of cofactors and mitochondrial peptides'],
        text: [
          'Compuestos como NAD+, glutatión, MOTS-C o SS-31 aparecen con frecuencia en estudios sobre metabolismo energético, cardiolipina y equilibrio redox. Cada uno actúa sobre una vía distinta y tiene niveles muy diferentes de evidencia clínica.',
          'Compounds such as NAD+, glutathione, MOTS-C, or SS-31 frequently appear in studies on energy metabolism, cardiolipin, and redox balance. Each acts on a distinct pathway and carries very different levels of clinical evidence.'
        ]
      },
      {
        heading: ['De la biología celular a la práctica clínica', 'From cell biology to clinical practice'],
        text: [
          'Que un compuesto mejore un marcador mitocondrial en un cultivo celular o en roedores no garantiza el mismo efecto en personas. Revisa siempre si existen ensayos clínicos controlados que midan resultados relevantes en humanos.',
          'Improving a mitochondrial marker in cell culture or rodents does not guarantee the same effect in people. Always check whether controlled clinical trials measure meaningful outcomes in humans.'
        ]
      }
    ],
    keyTakeaways: [
      ['El equilibrio redox busca balance, no eliminar por completo todas las señales oxidativas.', 'Redox balance is about homeostasis, not eliminating all oxidative signaling.'],
      ['El ejercicio físico, el sueño y la nutrición adecuada siguen siendo los principales reguladores de la función mitocondrial.', 'Exercise, sleep, and adequate nutrition remain the primary regulators of mitochondrial function.'],
      ['Distingue siempre entre biomarcadores de laboratorio y beneficios clínicos comprobados en personas.', 'Always distinguish laboratory biomarkers from proven clinical outcomes in humans.']
    ]
  },
  {
    group: 1,
    readMinutes: 4,
    title: ['Plumas, cartuchos y viales', 'Pens, cartridges and vials'],
    body: [
      'La presentación identifica el envase o dispositivo. Comprueba el nombre y la concentración de la etiqueta, además de las instrucciones específicas del fabricante.',
      'The product format identifies the container or device. Check the name, the labeled concentration and the manufacturer’s product-specific instructions.'
    ],
    sections: [
      {
        heading: ['Viales liofilizados y soluciones listas', 'Lyophilized vials and ready solutions'],
        text: [
          'Los viales suelen expresar su contenido total en miligramos (mg) o unidades internacionales (UI/IU), como "5mg Vial" o "10IU Vial". Ese número indica la cantidad total contenida en el frasco, no la concentración por mililitro.',
          'Vials usually express their total content in milligrams (mg) or international units (IU), such as "5mg Vial" or "10IU Vial". That figure indicates the total amount inside the vial, not the concentration per milliliter.'
        ]
      },
      {
        heading: ['Plumas precargadas y cartuchos', 'Prefilled pens and cartridges'],
        text: [
          'Las plumas y cartuchos diseñados por fabricantes regulados traen una concentración definida de fábrica y un mecanismo dosificador propio. Sus escalas no son intercambiables con otros dispositivos.',
          'Pens and cartridges made by regulated manufacturers come with a factory-defined concentration and dedicated delivery mechanism. Their markings are not interchangeable with other devices.'
        ]
      },
      {
        heading: ['Verificación básica de la etiqueta', 'Basic label verification'],
        text: [
          'Antes de comparar fichas o anotar información, confirma cinco datos de la etiqueta: nombre exacto del principio activo, cantidad total, volumen o concentración, número de lote y fecha de vencimiento.',
          'Before comparing entries or logging information, confirm five label details: exact active ingredient name, total amount, volume or concentration, lot number, and expiration date.'
        ]
      }
    ],
    keyTakeaways: [
      ['La cantidad total del envase (mg o IU) es diferente de la concentración (mg/mL o IU/mL).', 'Total container amount (mg or IU) is different from concentration (mg/mL or IU/mL).'],
      ['Nunca mezcles escalas de un dispositivo con las de otro sin revisar la ficha del fabricante.', 'Never mix markings from one device with another without checking the manufacturer reference.'],
      ['Anota lote y caducidad si necesitas llevar un registro completo para revisión profesional.', 'Record lot number and expiration date when keeping a complete log for professional review.']
    ]
  },
  {
    group: 1,
    readMinutes: 4,
    title: ['Cómo leer una ficha de reconstitución', 'Reading a reconstitution reference'],
    body: [
      'Distingue la cantidad total del envase, el volumen total de la solución y la concentración. El diluyente, la estabilidad y el almacenamiento se verifican en la ficha específica del producto.',
      'Distinguish the amount in the container, total solution volume and concentration. Check the exact product reference for diluent, stability and storage information.'
    ],
    sections: [
      {
        heading: ['Relación entre masa, volumen y concentración', 'Relationship between mass, volume and concentration'],
        text: [
          'La concentración resulta de dividir la masa total (en mg) entre el volumen total final de la solución (en mL). Por ejemplo, 5 mg en 2 mL equivalen a 2.5 mg/mL (2,500 mcg/mL).',
          'Concentration comes from dividing total mass (in mg) by total final solution volume (in mL). For example, 5 mg in 2 mL equals 2.5 mg/mL (2,500 mcg/mL).'
        ]
      },
      {
        heading: ['Conversión entre mg y mcg', 'Converting between mg and mcg'],
        text: [
          'Un miligramo equivale exactamente a 1,000 microgramos (1 mg = 1,000 mcg). Confundir mg con mcg introduce un error de mil veces, por lo que conviene verificar siempre la unidad antes de usar la calculadora.',
          'One milligram equals exactly 1,000 micrograms (1 mg = 1,000 mcg). Mixing up mg and mcg introduces a 1,000-fold error, so always verify the unit before using the calculator.'
        ]
      },
      {
        heading: ['Diluyente, estabilidad y cadena de frío', 'Diluent, stability and cold chain'],
        text: [
          'La compatibilidad del diluyente, el pH, la sensibilidad a la luz y la temperatura de conservación dependen de cada molécula y fabricante. La calculadora de Muscle House realiza únicamente conversiones matemáticas y no sustituye una ficha técnica.',
          'Diluent compatibility, pH, light sensitivity, and storage temperature depend on each molecule and manufacturer. Muscle House’s calculator performs math conversions only and does not replace a product datasheet.'
        ]
      }
    ],
    keyTakeaways: [
      ['1 mg = 1,000 mcg; revisa la unidad dos veces antes de calcular.', '1 mg = 1,000 mcg; double-check the unit before calculating.'],
      ['Concentración (mg/mL) = Masa total (mg) ÷ Volumen total (mL).', 'Concentration (mg/mL) = Total mass (mg) ÷ Total volume (mL).'],
      ['Conserva los datos de diluyente y almacenamiento únicamente desde la documentación oficial del producto.', 'Rely only on official product documentation for diluent and storage details.']
    ]
  },
  {
    group: 1,
    readMinutes: 3,
    title: ['Cómo identificar una presentación nasal', 'Identifying a nasal product'],
    body: [
      'Registra la concentración y si la etiqueta informa el contenido por pulverización o por volumen. El tipo de dosificador forma parte de la identificación del producto.',
      'Record the concentration and whether the label reports content per spray or per volume. The dispenser is part of the product’s identity.'
    ],
    sections: [
      {
        heading: ['Contenido por pulverización vs. concentración total', 'Content per spray vs. total concentration'],
        text: [
          'Algunas etiquetas expresan el contenido por cada activación de la bomba (por ejemplo, mcg por pulverización), mientras que otras muestran únicamente la concentración en mg/mL y el volumen total del frasco.',
          'Some labels express content per pump actuation (for example, mcg per spray), while others show only concentration in mg/mL and total bottle volume.'
        ]
      },
      {
        heading: ['Importancia del dispositivo dosificador', 'Importance of the spray pump'],
        text: [
          'El volumen liberado por cada pulsación depende de la válvula del envase (comúnmente entre 0.05 mL y 0.14 mL según el fabricante). Por eso dos frascos con la misma concentración pueden entregar cantidades distintas si usan bombas diferentes.',
          'The volume delivered per actuation depends on the bottle’s pump valve (commonly between 0.05 mL and 0.14 mL depending on the manufacturer). Two bottles with the same concentration can deliver different amounts if they use different pumps.'
        ]
      }
    ],
    keyTakeaways: [
      ['Comprueba si la etiqueta especifica el volumen por pulverización (mL/spray).', 'Check whether the label specifies volume per actuation (mL/spray).'],
      ['Compuestos como Semax o Selank suelen aparecer en literatura con formulaciones nasales específicas; no son equivalentes a otras vías.', 'Compounds like Semax or Selank often appear in literature with specific nasal formulations; they are not interchangeable with other routes.']
    ]
  },
  {
    group: 1,
    readMinutes: 3,
    title: ['Comparar la vía tópica con otras presentaciones', 'Comparing topical and other formats'],
    body: [
      'Para comparar estudios de piel o cabello, revisa la forma del producto, la vía estudiada y el resultado que midieron los investigadores.',
      'When comparing skin or hair studies, check the product format, the route studied and the outcome the investigators measured.'
    ],
    sections: [
      {
        heading: ['Barrera cutánea y exposición sistémica', 'Skin barrier and systemic exposure'],
        text: [
          'La piel limita el paso de moléculas grandes o cargadas. Un estudio que evalúa un sérum o crema cosmética (como GHK-Cu o SNAP-8 en piel) mide efectos locales superficiales y no puede extrapolarse automáticamente a una vía sistémica.',
          'Skin limits the passage of large or charged molecules. A study evaluating a cosmetic serum or cream (such as GHK-Cu or SNAP-8 on skin) measures local surface outcomes and cannot be automatically extrapolated to a systemic route.'
        ]
      },
      {
        heading: ['Qué revisar al leer estudios cosméticos', 'What to check when reading cosmetic studies'],
        text: [
          'Fíjate en el porcentaje de concentración en la fórmula, el vehículo (gel, crema, emulsión), el tamaño de la muestra, la duración en semanas y si existió grupo placebo o control.',
          'Look at the formula percentage, the vehicle (gel, cream, emulsion), sample size, duration in weeks, and whether a placebo or control group was used.'
        ]
      }
    ],
    keyTakeaways: [
      ['Los resultados de una formulación tópica no prueban seguridad ni eficacia para otra vía.', 'Results from a topical formulation do not prove safety or efficacy for another route.'],
      ['Compara siempre el mismo formato, concentración y variable medida entre estudios.', 'Always compare the same format, concentration, and measured endpoint across studies.']
    ]
  },
  {
    group: 2,
    readMinutes: 4,
    title: ['Interpretar estudios sobre hormona de crecimiento', 'Interpreting growth hormone studies'],
    body: [
      'Anota la indicación, la población y la duración del estudio. Revisa por separado los resultados y los eventos adversos descritos para esa población.',
      'Note the indication, population and study duration. Review the reported outcomes and adverse events for that population separately.'
    ],
    sections: [
      {
        heading: ['Hormona recombinante vs. secretagogos', 'Recombinant hormone vs. secretagogues'],
        text: [
          'La literatura distingue entre hormona de crecimiento recombinante (HGH 191AA) y secretagogos que estimulan la liberación endógena desde la hipófisis (como análogos de GHRH tipo Sermorelin, Tesamorelin o CJC-1295, y agonistas de grelina tipo Ipamorelin, GHRP-2, GHRP-6 o Hexarelin).',
          'Literature distinguishes between recombinant growth hormone (HGH 191AA) and secretagogues that stimulate endogenous release from the pituitary (such as GHRH analogs like Sermorelin, Tesamorelin, or CJC-1295, and ghrelin agonists like Ipamorelin, GHRP-2, GHRP-6, or Hexarelin).'
        ]
      },
      {
        heading: ['Población estudiada e indicación', 'Studied population and indication'],
        text: [
          'Muchos ensayos clínicos fueron diseñados para condiciones médicas específicas (por ejemplo, déficit diagnosticado de GH o lipodistrofia asociada al VIH en el caso de Tesamorelin). Los resultados en esas poblaciones no se trasladan directamente a adultos sanos.',
          'Many clinical trials were designed for specific medical conditions (for example, diagnosed GH deficiency or HIV-associated lipodystrophy in the case of Tesamorelin). Findings in those populations do not automatically transfer to healthy adults.'
        ]
      },
      {
        heading: ['Marcadores y efectos adversos', 'Markers and adverse events'],
        text: [
          'Además de cambios en composición corporal o niveles de IGF-1, los estudios vigilan tolerancia a la glucosa, retención de líquidos, molestias articulares y otros eventos adversos reportados a mediano y largo plazo.',
          'Beyond body composition changes or IGF-1 levels, studies monitor glucose tolerance, fluid retention, joint discomfort, and other medium- and long-term adverse events.'
        ]
      }
    ],
    keyTakeaways: [
      ['Un aumento temporal de GH o IGF-1 en sangre es un marcador bioquímico, no un resultado clínico por sí solo.', 'A temporary rise in blood GH or IGF-1 is a biochemical marker, not a standalone clinical outcome.'],
      ['Verifica siempre si el estudio fue en personas con déficit diagnosticado o en población general.', 'Always check whether the trial enrolled people with a diagnosed deficiency or the general population.']
    ]
  },
  {
    group: 2,
    readMinutes: 4,
    title: ['Cómo revisar un stack', 'Reviewing a stack'],
    body: [
      'Identifica cada componente y comprueba si las referencias corresponden a la combinación completa. Anota qué evidencia respalda únicamente a un componente.',
      'Identify each component and check whether the references concern the entire combination. Note which evidence applies to an individual component only.'
    ],
    sections: [
      {
        heading: ['Evidencia de la combinación vs. componentes aislados', 'Combination evidence vs. isolated components'],
        text: [
          'Con frecuencia, los stacks populares agrupan dos o más compuestos por afinidad temática (por ejemplo, recuperación o cognición), pero los estudios publicados suelen haber evaluado cada molécula por separado y no de manera conjunta.',
          'Popular stacks often group two or more compounds by theme (such as recovery or cognition), yet published studies usually evaluated each molecule separately rather than in combination.'
        ]
      },
      {
        heading: ['Solapamiento de mecanismos e interacciones', 'Mechanism overlap and interactions'],
        text: [
          'Cuando se combinan varios compuestos, es más difícil atribuir efectos o molestias a un solo elemento. Además, dos moléculas que actúan sobre el mismo eje hormonal o metabólico pueden solaparse o potenciar efectos no deseados.',
          'When multiple compounds are combined, it becomes harder to attribute effects or side effects to a single item. In addition, two molecules acting on the same hormonal or metabolic axis can overlap or amplify unwanted effects.'
        ]
      }
    ],
    keyTakeaways: [
      ['Los 10 stacks de referencia del catálogo son listas temáticas pendientes de revisión clínica, no protocolos recomendados.', 'The 10 reference stacks in the catalog are thematic lists pending clinical review, not recommended protocols.'],
      ['Comprueba siempre si un componente ni siquiera tiene ficha completa o solo cuenta con estudios preclínicos.', 'Always verify whether a component lacks a full entry or relies solely on preclinical studies.']
    ]
  },
  {
    group: 2,
    readMinutes: 5,
    title: ['Leer PubMed y registros de ensayos', 'Reading PubMed and trial records'],
    body: [
      'Busca el diseño, la población, la comparación y el resultado principal. En un registro también puedes revisar el estado del ensayo y si incluye resultados.',
      'Look for the design, study population, comparator and primary outcome. In a trial registry, also check the study status and whether it reports results.'
    ],
    sections: [
      {
        heading: ['Jerarquía rápida de diseños de estudio', 'Quick hierarchy of study designs'],
        text: [
          'Al abrir un enlace de PubMed o PMC, identifica primero el tipo de estudio: estudio in vitro (células), modelo animal (ratas/ratones), reporte de caso, estudio observacional, ensayo clínico aleatorizado (Fase 1, 2 o 3) o revisión sistemática/metaanálisis.',
          'When opening a PubMed or PMC link, first identify the study type: in vitro (cells), animal model (rats/mice), case report, observational study, randomized clinical trial (Phase 1, 2, or 3), or systematic review/meta-analysis.'
        ]
      },
      {
        heading: ['Qué mirar en ClinicalTrials.gov', 'What to look for on ClinicalTrials.gov'],
        text: [
          'Un registro con código NCT muestra la fase del ensayo, el estado de reclutamiento (en curso, completado, terminado), el número de participantes, el criterio principal de valoración y la pestaña "Study Results" si ya publicó datos.',
          'An NCT registry entry shows the trial phase, recruitment status (recruiting, completed, terminated), participant count, primary outcome measure, and the "Study Results" tab if data have been posted.'
        ]
      },
      {
        heading: ['Limitaciones y sesgos comunes', 'Common limitations and biases'],
        text: [
          'Revisa el tamaño de la muestra, la duración del seguimiento, el financiamiento y si las conclusiones del resumen reflejan fielmente los datos del texto completo.',
          'Check sample size, follow-up duration, funding disclosures, and whether abstract conclusions accurately match the full-text data.'
        ]
      }
    ],
    keyTakeaways: [
      ['Tener un enlace en PubMed no significa que un compuesto esté aprobado o probado en humanos.', 'Having a PubMed link does not mean a compound is approved or proven in humans.'],
      ['Prioriza ensayos clínicos aleatorizados en humanos y revisiones independientes sobre estudios aislados en animales.', 'Prioritize human randomized clinical trials and independent reviews over isolated animal studies.'],
      ['Los enlaces sin destino específico aparecen en la biblioteca solo como conteo para evitar referencias rotas o genéricas.', 'Unresolved links appear in the library only as a count to avoid broken or generic references.']
    ]
  },
  {
    group: 3,
    readMinutes: 3,
    title: ['Registrar una aplicación y revisar el historial', 'Logging an application and reviewing history'],
    body: [
      'En el mapa puedes registrar la fecha y la zona de una aplicación ya realizada. El historial muestra tus registros por fecha y zona.',
      'Use the map to record the date and area of an application that has already happened. The log shows your entries by date and area.'
    ],
    sections: [
      {
        heading: ['Diario retrospectivo personal', 'Personal retrospective log'],
        text: [
          'La herramienta de Mapa de aplicación está diseñada únicamente como un registro personal posterior a un evento ya ocurrido (por eso no permite fechas futuras). Las etiquetas y coordenadas sirven para organizar tu historial y no indican puntos ni técnicas de aplicación.',
          'The Application Map tool is designed strictly as a personal retrospective record of an event that has already occurred (which is why future dates are blocked). Labels and coordinates organize your log and do not indicate application points or techniques.'
        ]
      },
      {
        heading: ['Revisión de los últimos 7 días e historial completo', 'Reviewing the last 7 days and full history'],
        text: [
          'Usa el filtro de "Últimos 7 días" para ver la actividad reciente y "Todo" para consultar el historial completo ordenado de más reciente a más antiguo. Cada cuenta guarda sus registros de forma separada en el navegador.',
          'Use the "Last 7 days" filter to view recent activity and "All" to review the full history sorted newest first. Each account stores its records separately in the browser.'
        ]
      }
    ],
    keyTakeaways: [
      ['Anota observaciones breves y objetivas (hasta 250 caracteres) justo después del registro.', 'Add brief, objective notes (up to 250 characters) right after logging.'],
      ['Los registros locales dependen del navegador y la cuenta iniciada; si cambias de equipo, exporta o respalda tus notas.', 'Local records are scoped to the browser and signed-in account; back up notes if switching devices.']
    ]
  },
  {
    group: 3,
    readMinutes: 3,
    title: ['Guardar observaciones para una consulta', 'Saving notes for a consultation'],
    body: [
      'Lleva el nombre y la etiqueta del producto, la fecha de uso y cualquier observación relevante. Esa información ayuda a reconstruir la secuencia durante la consulta.',
      'Bring the product name and label, date of use and relevant observations. This helps reconstruct the sequence during a consultation.'
    ],
    sections: [
      {
        heading: ['Checklist antes de una consulta médica', 'Checklist before a medical consultation'],
        text: [
          'Reúne en un solo lugar: nombre exacto del compuesto, foto o texto de la etiqueta, fechas registradas en tu cronograma o historial, otros medicamentos o suplementos actuales, análisis de laboratorio recientes y cualquier síntoma o cambio percibido.',
          'Gather in one place: exact compound name, photo or text of the label, dates logged in your schedule or history, other current medications or supplements, recent lab work, and any symptoms or noticed changes.'
        ]
      },
      {
        heading: ['Preguntas útiles para tu profesional de salud', 'Helpful questions for your healthcare professional'],
        text: [
          'Pregunta qué evidencia clínica existe para tu objetivo concreto, qué análisis basales y de seguimiento convendría realizar, qué interacciones existen con tu historial médico y qué alternativas reguladas están disponibles.',
          'Ask what clinical evidence exists for your specific goal, which baseline and follow-up labs make sense, what interactions apply to your medical history, and what regulated alternatives are available.'
        ]
      }
    ],
    keyTakeaways: [
      ['Una línea de tiempo clara con fechas y etiquetas facilita enormemente la evaluación clínica.', 'A clear timeline with dates and labels makes clinical evaluation far more accurate.'],
      ['Incluye siempre todos los suplementos y fármacos concomitantes para evaluar interacciones.', 'Always include all concurrent supplements and medications so interactions can be assessed.']
    ]
  },
  {
    group: 3,
    readMinutes: 3,
    title: ['Revisar etiqueta, unidades y fuente', 'Checking labels, units and sources'],
    body: [
      'Revisa la unidad de cada número antes de compararlo. Si falta un dato en una ficha, conserva ese campo como pendiente y verifica la fuente original.',
      'Check the unit attached to each number before comparing it. Keep missing information marked as pending and check the original source.'
    ],
    sections: [
      {
        heading: ['Errores frecuentes de unidades', 'Common unit mistakes'],
        text: [
          'Las confusiones más comunes ocurren entre mg y mcg (factor de 1,000), entre volumen (mL) y marcas de una escala (por ejemplo, 100 marcas/mL), y entre UI/IU (unidades internacionales basadas en actividad biológica) y miligramos.',
          'The most common mix-ups happen between mg and mcg (a 1,000x factor), between volume (mL) and scale marks (for example, 100 marks/mL), and between IU (international units based on biological activity) and milligrams.'
        ]
      },
      {
        heading: ['Cómo tratar datos incompletos', 'Handling incomplete data'],
        text: [
          'Cuando una ficha del catálogo no incluye presentación o marca su protocolo como "Requiere revisión clínica", no completes los huecos por suposición. Trata ese campo como pendiente hasta contrastarlo con documentación clínica autorizada.',
          'When a catalog entry omits a presentation or marks its protocol as "Requires clinical review", never fill gaps by guessing. Treat that field as pending until verified against authoritative clinical documentation.'
        ]
      }
    ],
    keyTakeaways: [
      ['Nunca conviertas UI/IU a mg sin el factor específico de actividad de ese compuesto.', 'Never convert IU to mg without the compound-specific biological activity factor.'],
      ['Usa coma o punto decimal con claridad y comprueba siempre si la calculadora señala exceso de contenido o capacidad.', 'Use decimal commas or points carefully and always check if the calculator flags content or capacity overflow.']
    ]
  }
];

export const BODY_AREAS = [
  { id: 'upper-left', label: ['Brazo superior izquierdo', 'Left upper arm'], x: 76, y: 34 },
  { id: 'upper-right', label: ['Brazo superior derecho', 'Right upper arm'], x: 24, y: 34 },
  { id: 'abdomen-left', label: ['Abdomen izquierdo', 'Left abdomen'], x: 58, y: 49 },
  { id: 'abdomen-right', label: ['Abdomen derecho', 'Right abdomen'], x: 42, y: 49 },
  { id: 'thigh-left', label: ['Muslo izquierdo', 'Left thigh'], x: 60, y: 73 },
  { id: 'thigh-right', label: ['Muslo derecho', 'Right thigh'], x: 40, y: 73 },
  { id: 'other', label: ['Otra zona', 'Other area'], x: 50, y: 94 }
] as const;
