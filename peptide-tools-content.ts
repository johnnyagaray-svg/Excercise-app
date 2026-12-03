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
  ['Fundamentos', 'Fundamentals'], ['Presentaciones', 'Product formats'],
  ['Evidencia', 'Evidence'], ['Seguridad', 'Safety']
] as const;

export const GUIDES = [
  { group: 0, title: ['Qué es un péptido', 'What is a peptide?'], body: ['Un péptido es una cadena corta de aminoácidos. La longitud y la secuencia ayudan a identificarlo. Para interpretar una ficha, empieza por el nombre del compuesto exacto y su presentación.', 'A peptide is a short chain of amino acids. Length and sequence help identify it. Start with the exact compound name and product format when reading a reference entry.'] },
  { group: 0, title: ['Mitocondrias y equilibrio redox', 'Mitochondria and redox balance'], body: ['Las reacciones de oxidación y reducción participan en la producción celular de energía. Los resultados en células o animales ayudan a formular hipótesis que luego pueden estudiarse en humanos.', 'Oxidation and reduction reactions contribute to cellular energy production. Findings in cells or animals can support hypotheses for later human studies.'] },
  { group: 1, title: ['Plumas, cartuchos y viales', 'Pens, cartridges and vials'], body: ['La presentación identifica el envase o dispositivo. Comprueba el nombre y la concentración de la etiqueta, además de las instrucciones específicas del fabricante.', 'The product format identifies the container or device. Check the name, the labeled concentration and the manufacturer’s product-specific instructions.'] },
  { group: 1, title: ['Cómo leer una ficha de reconstitución', 'Reading a reconstitution reference'], body: ['Distingue la cantidad total del envase, el volumen total de la solución y la concentración. El diluyente, la estabilidad y el almacenamiento se verifican en la ficha específica del producto.', 'Distinguish the amount in the container, total solution volume and concentration. Check the exact product reference for diluent, stability and storage information.'] },
  { group: 1, title: ['Cómo identificar una presentación nasal', 'Identifying a nasal product'], body: ['Registra la concentración y si la etiqueta informa el contenido por pulverización o por volumen. El tipo de dosificador forma parte de la identificación del producto.', 'Record the concentration and whether the label reports content per spray or per volume. The dispenser is part of the product’s identity.'] },
  { group: 1, title: ['Comparar la vía tópica con otras presentaciones', 'Comparing topical and other formats'], body: ['Para comparar estudios de piel o cabello, revisa la forma del producto, la vía estudiada y el resultado que midieron los investigadores.', 'When comparing skin or hair studies, check the product format, the route studied and the outcome the investigators measured.'] },
  { group: 2, title: ['Interpretar estudios sobre hormona de crecimiento', 'Interpreting growth hormone studies'], body: ['Anota la indicación, la población y la duración del estudio. Revisa por separado los resultados y los eventos adversos descritos para esa población.', 'Note the indication, population and study duration. Review the reported outcomes and adverse events for that population separately.'] },
  { group: 2, title: ['Cómo revisar un stack', 'Reviewing a stack'], body: ['Identifica cada componente y comprueba si las referencias corresponden a la combinación completa. Anota qué evidencia respalda únicamente a un componente.', 'Identify each component and check whether the references concern the entire combination. Note which evidence applies to an individual component only.'] },
  { group: 2, title: ['Leer PubMed y registros de ensayos', 'Reading PubMed and trial records'], body: ['Busca el diseño, la población, la comparación y el resultado principal. En un registro también puedes revisar el estado del ensayo y si incluye resultados.', 'Look for the design, study population, comparator and primary outcome. In a trial registry, also check the study status and whether it reports results.'] },
  { group: 3, title: ['Registrar una aplicación y revisar el historial', 'Logging an application and reviewing history'], body: ['En el mapa puedes registrar la fecha y la zona de una aplicación ya realizada. El historial muestra tus registros por fecha y zona.', 'Use the map to record the date and area of an application that has already happened. The log shows your entries by date and area.'] },
  { group: 3, title: ['Guardar observaciones para una consulta', 'Saving notes for a consultation'], body: ['Lleva el nombre y la etiqueta del producto, la fecha de uso y cualquier observación relevante. Esa información ayuda a reconstruir la secuencia durante la consulta.', 'Bring the product name and label, date of use and relevant observations. This helps reconstruct the sequence during a consultation.'] },
  { group: 3, title: ['Revisar etiqueta, unidades y fuente', 'Checking labels, units and sources'], body: ['Revisa la unidad de cada número antes de compararlo. Si falta un dato en una ficha, conserva ese campo como pendiente y verifica la fuente original.', 'Check the unit attached to each number before comparing it. Keep missing information marked as pending and check the original source.'] }
] as const;

export const BODY_AREAS = [
  { id: 'upper-left', label: ['Brazo superior izquierdo', 'Left upper arm'], x: 76, y: 34 },
  { id: 'upper-right', label: ['Brazo superior derecho', 'Right upper arm'], x: 24, y: 34 },
  { id: 'abdomen-left', label: ['Abdomen izquierdo', 'Left abdomen'], x: 58, y: 49 },
  { id: 'abdomen-right', label: ['Abdomen derecho', 'Right abdomen'], x: 42, y: 49 },
  { id: 'thigh-left', label: ['Muslo izquierdo', 'Left thigh'], x: 60, y: 73 },
  { id: 'thigh-right', label: ['Muslo derecho', 'Right thigh'], x: 40, y: 73 },
  { id: 'other', label: ['Otra zona', 'Other area'], x: 50, y: 94 }
] as const;
