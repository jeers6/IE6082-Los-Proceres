// Conserva el orden de las entradas existentes: su posición determina el UUID de importación.
const entries = [
  ['fundacion', '1974-06-11', 'noticia', 'El origen vecinal de Los Próceres',
    'La iniciativa de la urbanización se convirtió en el Colegio Nacional 6082.',
    'Las familias de la urbanización Los Próceres impulsaron la creación de una escuela para sus hijos y organizaron aportes y actividades para hacerla posible. La Resolución Zonal N.º 1124, del 11 de junio de 1974, creó el Colegio Nacional 6082. La reseña del plantel sitúa también en 1974 el trámite para incorporar el nombre Los Próceres.',
    'https://losproceres.edu.pe/nosotros2/'],
  ['coordinacion-ugel', '2022-11-12', 'noticia', 'Coordinación con la UGEL 07 para renovar el plantel',
    'Escuelas Bicentenario incluyó a Los Próceres en una reunión sobre cuatro proyectos de Lima Sur.',
    'Los equipos del programa y de la UGEL 07 trataron el inventario de bienes de las escuelas beneficiarias. El inventario permitiría distinguir qué materiales podían conservarse o trasladarse a los espacios temporales. La reunión también abordó la continuidad del servicio de alimentación escolar durante el traslado.',
    'https://peip-eb.gob.pe/se-coordina-con-ugel-07-ejecucion-de-cuatro-proyectos-de-infraestructura-educativa-en-lima-sur/'],
  ['espacios-temporales', '2023-04-18', 'noticia', 'Acuerdo sobre los espacios temporales de Los Próceres',
    'La comunidad educativa acordó usar espacios propuestos por la UGEL 07 durante las obras.',
    'Escuelas Bicentenario informó que la escuela utilizaría ambientes temporales para mantener las clases de primaria y secundaria mientras se renovaba el local. El acuerdo permitió avanzar con la implementación de la sede provisional.',
    'https://www.gob.pe/institucion/escuelasbicentenario/noticias/747130-se-definen-espacios-temporales-para-proyecto-de-escuela-bicentenario-6082-los-proceres-en-surco'],
  ['escuela-provisional', '2024-03-20', 'noticia', 'Así funcionaron los espacios escolares durante las obras',
    'El programa Escuelas Bicentenario mostró los ambientes utilizados por la comunidad durante 2024.',
    'El registro audiovisual del proyecto muestra el uso de las aulas temporales mientras avanzaba la construcción del nuevo plantel en Surco. Los espacios provisionales permitieron mantener la actividad escolar durante la intervención. La fecha corresponde a la publicación del registro audiovisual.',
    'https://www.youtube.com/watch?v=nTnkhIRtqks'],
  ['programa-metropolitano', '2024-05-29', 'noticia', 'Los Próceres en el programa de renovación de Lima Metropolitana',
    'La institución figuró en el anuncio de once escuelas renovadas para nueve distritos.',
    'El anuncio de Escuelas Bicentenario explicó el alcance de las obras previstas en Lima Metropolitana y situó a Los Próceres entre las instituciones de Surco. Entre las características del programa estaban los ambientes flexibles para que una misma aula pudiera adaptarse a distintas dinámicas de trabajo.',
    'https://peip-eb.gob.pe/ministerio-de-educacion-entregara-11-nuevas-escuelas-bicentenario-en-lima-metropolitana/'],
  ['desfile-surco', '2024-07-12', 'evento', 'Reconocimiento a secundaria en el desfile escolar de Surco',
    'La Municipalidad registró a Los Próceres en el tercer puesto del desfile de secundaria.',
    'La actividad cívica reunió a delegaciones escolares en la Plaza de Armas de Surco Pueblo por las celebraciones de la Independencia. Los resultados publicados el 12 de julio distinguen los puestos del desfile de los del concurso de escoltas. Los Próceres obtuvo el reconocimiento en la clasificación del desfile de secundaria.',
    'https://www.gob.pe/institucion/munisantiagodesurco/noticias/1170900-mas-de-400-escolares-desbordan-civismo-y-patriotismo-en-la-plaza-de-armas-de-surco-pueblo'],
  ['inauguracion-bicentenario', '2024-09-02', 'noticia', 'Los Próceres inauguró su plantel renovado',
    'Escuelas Bicentenario entregó la infraestructura de primaria y secundaria en Surco.',
    'La renovación reunió aulas, talleres de Educación para el Trabajo, ambientes de arte, laboratorios, biblioteca y losas multiusos. El proyecto incorporó también aulas de innovación con equipamiento digital y una sala de usos múltiples. La inauguración se realizó el 2 de septiembre de 2024.',
    'https://www.gob.pe/institucion/escuelasbicentenario/noticias/1013920-inauguramos-la-escuela-bicentenario-6082-los-proceres-para-mas-de-2500-estudiantes-en-surco', true],
  ['bodas-de-oro', '2024-11-29', 'evento', 'Los Próceres celebró sus bodas de oro',
    'La comunidad conmemoró cincuenta años de historia en la sede renovada.',
    'Estudiantes, docentes, personal y familias participaron en la conmemoración, que incluyó actividades artísticas y culturales. La Municipalidad publicó su nota el 29 de noviembre de 2024. El aniversario recuerda la creación del colegio en junio de 1974.',
    'https://www.gob.pe/institucion/munisantiagodesurco/noticias/1271381-alcalde-de-surco-participa-en-el-50-aniversario-de-la-escuela-bicentenario-los-proceres'],
  ['apertura-escolar-2026', '2026-03-16', 'evento', 'La comunidad inició el año escolar 2026 en Los Próceres',
    'La Municipalidad de Surco acompañó el retorno a clases en el plantel.',
    'La jornada de Buen Inicio del Año Escolar reunió a estudiantes y docentes en la sede de Santiago de Surco. La Municipalidad eligió Los Próceres para su actividad de apertura y recordó el origen del colegio en 1974, así como el trabajo de las familias y docentes en la formación escolar.',
    'https://www.munisurco.gob.pe/surco-dio-inicio-al-ano-escolar-2026-en-el-colegio-los-proceres/', true],
  ['ficha-bicentenario', '2026-08-19', 'noticia', 'Ficha de la renovación de Los Próceres',
    'El programa Escuelas Bicentenario documenta la transformación del colegio y su alcance.',
    'La ficha ubica el proyecto en el paquete de inversión 4 y presenta recursos para comparar los ambientes antes y después de las obras. También distingue la proyección de beneficiarios a diez años de las cifras de matrícula informadas por otras entidades. La fecha corresponde al corte de inversión indicado en la ficha.',
    'https://peip-eb.gob.pe/nuestros_proyectos/ie-6082-los-proceres/'],
  ['prevencion-minsa', '2025-09-22', 'evento', 'Los Próceres acogió una jornada de orientación del Minsa',
    'El Ministerio de Salud eligió el plantel para iniciar una semana de prevención.',
    'El Ministerio de Salud presentó en Los Próceres la Semana de Prevención del Embarazo Adolescente. La jornada acercó información de salud preventiva a la comunidad educativa del distrito de Surco. El Minsa publicó posteriormente el alcance de la campaña y su contexto nacional.',
    'https://www.gob.pe/institucion/minsa/noticias/1250880-la-mejor-proteccion-es-una-buena-decision-minsa-lanza-semana-de-prevencion-de-embarazo-adolescente-en-surco'],
  ['ceremonia-civica-2025', '2025-12-17', 'evento', 'Jornada cívica en Los Próceres',
    'El Ministerio de Defensa informó sobre una ceremonia dedicada a los símbolos nacionales.',
    'Los Próceres fue una de las sedes de las ceremonias escolares reseñadas por el Ministerio de Defensa en diciembre de 2025. La actividad se centró en el respeto a los símbolos nacionales y la participación cívica desde la escuela. La fecha corresponde a la publicación de la nota ministerial.',
    'https://www.gob.pe/institucion/mindef/noticias/1314648-mindef-y-comandantes-generales-de-las-ff-aa-participan-en-ceremonias-patrioticas-en-colegios-de-lima'],
]

export const institutionalNews = entries.map(([slug, publish_date, category, title, excerpt, body, source, featured = false], index) => ({
  id: '60820000-0000-4000-8000-' + String(index + 1).padStart(12, '0'),
  slug, publish_date, category, title, excerpt, content: body + '\n\nFuente: ' + source, featured, published: true,
}))

export const historicalEvents = [
  { id: '60820000-0000-4000-9000-000000000001', title: 'Inauguración del plantel renovado', event_on: '2024-09-02', description: institutionalNews.find(row => row.slug === 'inauguracion-bicentenario').content },
  { id: '60820000-0000-4000-9000-000000000002', title: 'Jornada de inicio del año escolar 2026', event_on: '2026-03-16', description: institutionalNews.find(row => row.slug === 'apertura-escolar-2026').content },
].map(row => ({ ...row, location: 'I.E. N.º 6082 Los Próceres, Santiago de Surco', published: true }))

export function archiveNews(mode) {
  const rows = [...institutionalNews].sort((a, b) => b.publish_date.localeCompare(a.publish_date))
  return { data: mode === 'latest' ? rows.slice(0, 3) : mode === 'all' ? rows : rows.filter(row => row.id === mode) }
}
