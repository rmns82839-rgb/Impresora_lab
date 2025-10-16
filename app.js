// =================================================================
// 1. MAPEO DE REGLAS
// =================================================================
const MAPA_TUBOS = {
    // --- MUESTRAS DE SANGRE (LILA, AZUL, AMARILLO) ---
    "HEMOGLOBINA GLICOSILADA": { muestra: "LILA", codigo: "LILA-EDTA", aditivo: "EDTA K2", cantidad: 1, alternativas: ["HBA1C"] },
    "HEMOGRAMA": { muestra: "LILA", codigo: "LILA-EDTA", aditivo: "EDTA K2", cantidad: 1, alternativas: ["CUADRO HEMATICO"] },
    "HORMONA PARATIROIDEA": { muestra: "LILA", codigo: "LILA-EDTA", aditivo: "EDTA K2", cantidad: 2, alternativas: ["PTH"] },
    "BNP": { muestra: "LILA", codigo: "LILA-EDTA", aditivo: "EDTA K2", cantidad: 2, alternativas: [] },
    "TIEMPO DE PROTROMBINA": { muestra: "AZUL", codigo: "AZUL-CITRATO", aditivo: "Citrato de Sodio", cantidad: 1, alternativas: ["PT", "TP"] },
    "TIEMPO DE TROMBOPLASTINA PARCIAL ACTIVADA": { muestra: "AZUL", codigo: "AZUL-CITRATO", aditivo: "Citrato de Sodio", cantidad: 1, alternativas: ["PTT"] },
    "DIMERO D": { muestra: "AZUL", codigo: "AZUL-CITRATO", aditivo: "Citrato de Sodio", cantidad: 1, alternativas: [] },

    "GRUPO AMARILLO QUIMICA": { muestra: "AMARILLO", codigo: "AMARILLO-GEL", aditivo: "Gel Separador", cantidad: 5, alternativas: [
        "HORMONA ESTIMULANTE DEL TIROIDES", "TSH", "TIROXINA LIBRE", "T4L", "TRIYODOTIROXINA", "T3", "PERFIL LIPIDICO", 
        "COLESTEROL", "HDL", "LDL", "TRIGLICERIDOS", "GLUCOSA", "PERFIL HEPATICO", "PRO BNP",
        "VITAMINA D 25 DIHIDROXI", "CREATININA", "NITROGENO UREICO", "BUN", "POTASIO", "SODIO", 
        "BILIRRUBINAS TOTAL Y DIRECTA", "IONOGRAMA", "CLORO", "BICARBONATO", "CALCIO", "LIPASA", 
        "ANTÍGENO ESPECÍFICO DE PROSTATA", "PSA", "TRANSAMINASAS", 
    ]},

    "EXAMEN PRE Y POST CARGA": { muestra: "AMARILLO", codigo: "AMARILLO-PREPOST-EXTRA", aditivo: "Gel Separador (Pre/Post)", cantidad: 1, alternativas: [
        "GLUCOSA PRE Y POST CARGA DE GLUCOSA", "INSULINA PRE Y POST CARGA DE GLUCOSA", 
        "GLUCOSA PRE Y POST PRANDIAL", "INSULINA PRE Y POST PRANDIAL", "INSULINA PRE Y POST GLUCOSA"
    ]},

    // --- OTRAS MUESTRAS ---
    "UROANÁLISIS": { muestra: "ORINA", codigo: "ORINA-ROUTINE", aditivo: "Contenedor Estéril", cantidad: 1, alternativas: ["PARCIAL DE ORINA"] },
    "UROCULTIVO": { muestra: "ORINA", codigo: "ORINA-CULTIVO", aditivo: "Contenedor Estéril", cantidad: 1, alternativas: ["URO CULTIVO", "CULTIVO DE ORINA"] },
    "PROTEINURIA": { muestra: "ORINA", codigo: "ORINA-ESPECIAL", aditivo: "Orina 24h/muestra", cantidad: 1, alternativas: ["PROTEINAS EN ORINA"] },
    "MICROALBUMINURIA": { muestra: "ORINA", codigo: "ORINA-ESPECIAL", aditivo: "Orina 24h/muestra", cantidad: 1, alternativas: ["MICRO ALBUMINURIA"] },
    "SANGRE OCULTA EN HECES": { muestra: "HECES", codigo: "HECES-SANGRE", aditivo: "Contenedor", cantidad: 1, alternativas: ["SANGRE OCULTA"] },
    "COPROSCÓPICO": { muestra: "HECES", codigo: "HECES-PARASITOS", aditivo: "Contenedor", cantidad: 1, alternativas: ["COPROS", "COPROSCOPICO"] },
    "COPROCULTIVO": { muestra: "HECES", codigo: "HECES-CULTIVO", aditivo: "Contenedor Estéril", cantidad: 1, alternativas: [] },
};

let muestrasAgrupadas = {}; // Objeto global para manipulación interactiva

// =================================================================
// 2. FUNCIÓN DE NORMALIZACIÓN DE EXÁMENES
// =================================================================
function normalizarExamen(nombreExamen) {
    const nombreLimpio = nombreExamen
        .replace(/^[0-9\s]+/, '') 
        .replace(/[\[\]]/g, '')
        .trim()
        .toUpperCase();

    for (const nombreCanonico in MAPA_TUBOS) {
        if (nombreCanonico === nombreLimpio) {
            return nombreCanonico;
        }
        if (MAPA_TUBOS[nombreCanonico].alternativas.some(alt => alt.toUpperCase() === nombreLimpio)) {
            return nombreCanonico;
        }
    }
    
    return null; 
}

// =================================================================
// 3. MANEJADOR DE ARCHIVOS Y PERSISTENCIA
// =================================================================

function processCSV(csvText) {
    const data = parseCSV(csvText, ','); 
    
    muestrasAgrupadas = agruparMuestras(data); // Almacena globalmente
    displayOutput(muestrasAgrupadas);
    
    const zplFinal = generarMultiplesZPL(muestrasAgrupadas);
    document.getElementById('zplOutput').value = zplFinal;
}

document.getElementById('csvFile').addEventListener('change', handleFileUpload);

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const csvText = e.target.result;
        saveFileContent(csvText); 
        processCSV(csvText);
    };
    reader.readAsText(file, 'UTF-8'); 
}

function saveFileContent(content) {
    try {
        localStorage.setItem('lastLoadedCSV', content);
    } catch (e) {
        console.warn("No se pudo guardar en localStorage.");
    }
}

function loadFileContent() {
    try {
        const savedContent = localStorage.getItem('lastLoadedCSV');
        if (savedContent) {
            console.log("Cargando archivo CSV desde la última sesión...");
            processCSV(savedContent);
        }
    } catch (e) {
        console.error("Error al cargar desde localStorage.");
    }
}

window.onload = loadFileContent;


function parseCSV(csvText, delimiter) {
    const lines = csvText.split('\n').filter(line => line.trim() !== '');
    if (lines.length <= 1) return [];
    
    const headers = lines[0].split(delimiter).map(h => h.trim());
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(delimiter).map(v => v.trim());
        if (values.length >= headers.length - 1) { 
            let obj = {};
            headers.forEach((header, index) => {
                obj[header] = values[index] || ''; 
            });
            data.push(obj);
        }
    }
    return data;
}

// =================================================================
// 4. LÓGICA DE AGRUPACIÓN (FILTRADO FSFB/FSB REFORZADO)
// =================================================================
function agruparMuestras(data) {
    const pacientes = {};

    data.forEach(row => {
        // FILTRADO REFORZADO:
        // 1. Obtiene el valor, lo pone en mayúsculas, quita espacios.
        const tipoCliente = row['Tipo cliente'] ? row['Tipo cliente'].toUpperCase().trim().replace(/\s/g, '') : '';
        
        // 2. Si el valor es FSFB o FSB, es ignorado.
        if (tipoCliente.includes('FSFB') || tipoCliente.includes('FSB')) {
            return; 
        }
        
        // 3. Si la fila de Lucia está corrupta y lee OTRO campo (ej: Exámenes) como Tipo cliente,
        // esto podría causar problemas. La mejor forma de solucionarlo es con el botón de Eliminar.

        const id = row['N° Solicitud'];
        const nombrePaciente = row['Nombre Paciente'];
        const documento = row['N° Documento'];
        const examenColumna = row['Examenes solicitados'];
        
        if (!id || !examenColumna) return;

        if (!pacientes[id]) {
            pacientes[id] = { id: id, nombre: nombrePaciente, documento: documento, tubos: {} };
        }

        const listaExamenes = examenColumna.split('//').map(e => e.trim()).filter(e => e.length > 0);
        
        listaExamenes.forEach(examenConCodigo => {
            
            const nombreCanonico = normalizarExamen(examenConCodigo);
            
            if (nombreCanonico) {
                const tuboInfo = MAPA_TUBOS[nombreCanonico];
                
                let codigoAgrupacion = nombreCanonico; 
                
                if (tuboInfo.muestra === "AMARILLO") {
                    if (nombreCanonico === "EXAMEN PRE Y POST CARGA") {
                        codigoAgrupacion = "AMARILLO-PREPOST-EXTRA";
                    } else {
                        codigoAgrupacion = "AMARILLO-GRUPO";
                    }
                } else if (tuboInfo.muestra === "LILA" || tuboInfo.muestra === "AZUL") {
                    codigoAgrupacion = tuboInfo.codigo;
                }
                
                if (!pacientes[id].tubos[codigoAgrupacion]) {
                    pacientes[id].tubos[codigoAgrupacion] = {
                        muestra: tuboInfo.muestra,
                        color: tuboInfo.color || tuboInfo.muestra,
                        aditivo: tuboInfo.aditivo,
                        cantidad: tuboInfo.cantidad, 
                        examenes: []
                    };
                }
                
                if (!pacientes[id].tubos[codigoAgrupacion].examenes.includes(nombreCanonico)) {
                    pacientes[id].tubos[codigoAgrupacion].examenes.push(nombreCanonico);
                }
            }
        });
    });
    return pacientes;
}

// =================================================================
// 5. MUESTRA EN PANTALLA Y FUNCIÓN DE BORRADO
// =================================================================

// FUNCIÓN DE BORRADO: Actualiza el objeto global y redibuja la interfaz.
function eliminarPaciente(ordenId) {
    if (muestrasAgrupadas[ordenId]) {
        delete muestrasAgrupadas[ordenId];
        displayOutput(muestrasAgrupadas);

        // Regenerar el ZPL
        const zplFinal = generarMultiplesZPL(muestrasAgrupadas);
        document.getElementById('zplOutput').value = zplFinal;

        alert(`Orden ${ordenId} eliminada.`);
    }
}

function displayOutput(muestrasAgrupadas) {
    const outputContainer = document.getElementById('output');
    
    let outputHTML = '';
    const idsPacientesImportados = Object.keys(muestrasAgrupadas);
    const totalPacientesImportados = idsPacientesImportados.length;

    if (totalPacientesImportados === 0) {
        outputHTML += "⚠️ **0 ÓRDENES DE PACIENTE LISTAS PARA ETIQUETADO.**<br>";
        outputHTML += "Carga un archivo o revisa si todas las órdenes son FSFB o no contienen exámenes mapeados.";
        outputContainer.innerHTML = outputHTML;
        document.getElementById('zplOutput').value = '';
        return;
    }

    outputHTML += `✅ **${totalPacientesImportados} ÓRDENES DE PACIENTE LISTAS PARA ETIQUETADO.**<br><br>`;

    for (const id in muestrasAgrupadas) {
        const paciente = muestrasAgrupadas[id];
        const tubos = paciente.tubos;
        const totalStickers = Object.values(tubos).reduce((sum, tubo) => sum + tubo.cantidad, 0); 

        outputHTML += `
            <div style="border: 1px solid #ccc; padding: 10px; margin-bottom: 15px; background: #fff;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <strong style="font-size: 1.1em;">➡️ ORDEN: ${id} - ${paciente.nombre} (Doc: ${paciente.documento})</strong>
                    <button 
                        onclick="eliminarPaciente('${id}')" 
                        style="background-color: #dc3545; color: white; border: none; padding: 5px 10px; cursor: pointer; border-radius: 4px;">
                        🗑️ Eliminar
                    </button>
                </div>
                <p>*** TOTAL DE STICKERS REQUERIDOS: ${totalStickers} ***</p>
                <ul style="list-style: none; padding-left: 0;">`;
        
        for (const codigo in tubos) {
            const tubo = tubos[codigo];
            const examenesStr = tubo.examenes.join(', ');
            outputHTML += `<li>[${tubo.cantidad}x ${tubo.muestra}]: ${tubo.color} (${tubo.aditivo}) | Pruebas: ${examenesStr}</li>`;
        }
        
        outputHTML += `</ul></div>`;
    }
    
    outputContainer.innerHTML = outputHTML;
}

// =================================================================
// 6. GENERACIÓN DEL CÓDIGO ZPL
// =================================================================
function generarZPL(paciente, tuboInfo, nEtiqueta, i) {
    const idMuestra = `${paciente.id}-${tuboInfo.muestra.substring(0, 3)}-${nEtiqueta}`;
    const nombrePaciente = paciente.nombre.substring(0, 25);
    const examenes = tuboInfo.examenes.join(', ').substring(0, 45) + '...';
    
    const etiquetaMuestra = tuboInfo.muestra === 'AMARILLO' || tuboInfo.muestra === 'LILA' || tuboInfo.muestra === 'AZUL'
        ? `TUBO: ${tuboInfo.color} | ${tuboInfo.aditivo}`
        : `MUESTRA: ${tuboInfo.muestra} | ${tuboInfo.aditivo}`;
    
    let zpl = `^XA
^PW400
^LL200
^MTD
^LH0,0

// 1. CODIGO DE BARRAS (Code 128)
^FO20,20^BY3
^BCN,70,Y,N,N
^FD${idMuestra}^FS
^FO20,95^ADN,18,10^FD${idMuestra}^FS

// 2. NOMBRE Y DOCUMENTO DEL PACIENTE
^FO20,120^ADN,18,10
^FD${nombrePaciente} (Doc: ${paciente.documento})^FS

// 3. TIPO Y COLOR/CONTENEDOR (Muestra el contador si es más de 1)
^FO20,150^ADN,24,14^FB360,1,0,C^FD${etiquetaMuestra} (${i + 1}/${tuboInfo.cantidad})^FS 

// 4. EXAMENES INCLUIDOS
^FO20,175^ADN,10,6
^FDEX: ${examenes}^FS

^XZ
`;
    return zpl;
}

function generarMultiplesZPL(muestrasAgrupadas) {
    let zplCompleto = '';
    let etiquetaContador = 1;

    for (const id in muestrasAgrupadas) {
        const paciente = muestrasAgrupadas[id];
        
        for (const codigoTubo in paciente.tubos) {
            const tubo = paciente.tubos[codigoTubo];
            
            for(let i = 0; i < tubo.cantidad; i++){
                zplCompleto += generarZPL(paciente, tubo, etiquetaContador, i);
                etiquetaContador++;
            }
        }
    }
    return zplCompleto;
}