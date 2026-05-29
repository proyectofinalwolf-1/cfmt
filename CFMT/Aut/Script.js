
// TABLA DE REGLAS LEXICAS ============================================================
const REGLAS = {
    'HECHO_POS': /hecho_positivo/g,
    'HECHO_NEG': /hecho_negativo/g,
    'ENTONCES': /entonces/g,
    'MOSTRAR': /mostrar/g,
    'ASIGNAR': /=/g,
    'PAREN_IZQ': /\(/g,
    'PAREN_DER': /\)/g,
    'LLAVE_IZQ': /\{/g,
    'LLAVE_DER': /\}/g,
    'NUMERO': /\d+(?:\.\d+)?/g,
    'STRING': /"[^"]*"/g,
    'IDENT': /[a-zA-Z_][a-zA-Z0-9_]*/g,
    'OP_REL': />=|<=|==|!=|>|</g,
    'ESPACIO': /[ \t\n\r]+/g
};


// ACTUALIZAR ESTADO VISUAL DEL AUTOMATA ============================================================
function actualizarEstado(paso, estado, mensaje = '') {
    const stepElement = document.getElementById(`step-${paso}`);
    const statusElement = document.getElementById(`status-${paso}`);
    
    if (!stepElement) return;
    
    if (estado === 'activo') {
        stepElement.classList.add('active');
        stepElement.classList.remove('completed');
        statusElement.innerHTML = 'En proceso...';
    } else if (estado === 'completado') {
        stepElement.classList.remove('active');
        stepElement.classList.add('completed');
        statusElement.innerHTML = 'Completado';
    } else if (estado === 'error') {
        stepElement.classList.remove('active', 'completed');
        statusElement.innerHTML = `Error: ${mensaje}`;
    }
}

// 1. ANALISIS LEXICO  ============================================================
function analisisLexico(codigo) {
    actualizarEstado('lexico', 'activo');
    
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                const tokens = [];
                let posicion = 0;
                let linea = 1;
                let columna = 1;
                
                while (posicion < codigo.length) {
                    let encontrado = false;
                    
                    for (const [tipo, patron] of Object.entries(REGLAS)) {
                        patron.lastIndex = posicion;
                        const match = patron.exec(codigo);
                        
                        if (match && match.index === posicion) {
                            const valor = match[0];
                            if (tipo !== 'ESPACIO') {
                                tokens.push({ 
                                    tipo: tipo, 
                                    valor: valor,
                                    linea: linea,
                                    columna: columna
                                });
                            }
                            
                            // Actualizar linea y columna
                            const saltos = (valor.match(/\n/g) || []).length;
                            if (saltos > 0) {
                                linea += saltos;
                                columna = valor.length - valor.lastIndexOf('\n');
                            } else {
                                columna += valor.length;
                            }
                            
                            posicion += valor.length;
                            encontrado = true;
                            break;
                        }
                    }
                    
                    if (!encontrado) {
                        if (codigo[posicion] === '\n') {
                            linea++;
                            columna = 1;
                            posicion++;
                        } else {
                            throw new Error(`Caracter no reconocido: '${codigo[posicion]}' en linea ${linea}`);
                        }
                    }
                }
                
                const tokensLista = document.getElementById('tokens-lista');
                if (tokens.length === 0) {
                    tokensLista.innerHTML = '<div class="error">No se encontraron tokens</div>';
                } else {
                    tokensLista.innerHTML = tokens.map(t => 
                        `<div class="token-item">[${t.tipo}] -> "${t.valor}" (L:${t.linea})</div>`
                    ).join('');
                }
                
                actualizarEstado('lexico', 'completado');
                resolve(tokens);
                
            } catch (error) {
                actualizarEstado('lexico', 'error', error.message);
                reject(error);
            }
        }, 600);
    });
}

// 2. ANALISIS SINTACTICO (CORREGIDO - MANEJA HECHOS ANIDADOS) ============================================================
function analisisSintactico(tokens) {
    actualizarEstado('sintactico', 'activo');
    
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                let posicion = 0;
                const ast = [];
                
                function tokenActual() {
                    return posicion < tokens.length ? tokens[posicion] : null;
                }
                
                function consumir(tipoEsperado) {
                    const token = tokenActual();
                    if (token && token.tipo === tipoEsperado) {
                        posicion++;
                        return token;
                    }
                    return null;
                }
                
                function esperar(tipoEsperado) {
                    const token = consumir(tipoEsperado);
                    if (!token) {
                        const actual = tokenActual();
                        throw new Error(`Se esperaba ${tipoEsperado}, encontrado ${actual ? actual.tipo : 'FIN'}`);
                    }
                    return token;
                }
                
                function parsearExpresion() {
                    const token = tokenActual();
                    if (!token) throw new Error('Expresion incompleta');
                    
                    if (token.tipo === 'NUMERO') {
                        consumir('NUMERO');
                        return { tipo: 'num', valor: parseFloat(token.valor) };
                    } else if (token.tipo === 'IDENT') {
                        consumir('IDENT');
                        return { tipo: 'var', nombre: token.valor };
                    }
                    throw new Error(`Expresion invalida: ${token.tipo}`);
                }
                
                function parsearCondicion() {
                    esperar('PAREN_IZQ');
                    const izquierda = parsearExpresion();
                    const opToken = esperar('OP_REL');
                    const operador = opToken.valor;
                    const derecha = parsearExpresion();
                    esperar('PAREN_DER');
                    
                    return { 
                        izquierda: izquierda, 
                        operador: operador, 
                        derecha: derecha 
                    };
                }
                
                function parsearBloque() {
                    const instrucciones = [];
                    esperar('LLAVE_IZQ');
                    
                    while (tokenActual() && tokenActual().tipo !== 'LLAVE_DER') {
                        const token = tokenActual();
                        
                        // Mostrar: mostrar("texto") o mostrar(variable)
                        if (token.tipo === 'MOSTRAR') {
                            consumir('MOSTRAR');
                            esperar('PAREN_IZQ');
                            
                            let argumento;
                            const sigToken = tokenActual();
                            if (sigToken && sigToken.tipo === 'STRING') {
                                const strToken = consumir('STRING');
                                argumento = { tipo: 'string', valor: strToken.valor.slice(1, -1) };
                            } else if (sigToken && sigToken.tipo === 'IDENT') {
                                argumento = parsearExpresion();
                            } else if (sigToken && sigToken.tipo === 'NUMERO') {
                                argumento = parsearExpresion();
                            } else {
                                throw new Error(`Argumento invalido para mostrar: ${sigToken ? sigToken.tipo : 'null'}`);
                            }
                            
                            esperar('PAREN_DER');
                            instrucciones.push({ tipo: 'mostrar', argumento: argumento });
                        }
                        // Asignacion: variable = expresion
                        else if (token.tipo === 'IDENT') {
                            const varNombre = token.valor;
                            consumir('IDENT');
                            
                            if (tokenActual() && tokenActual().tipo === 'ASIGNAR') {
                                consumir('ASIGNAR');
                                const valor = parsearExpresion();
                                instrucciones.push({ tipo: 'asignar', variable: varNombre, valor: valor });
                            } else {
                                throw new Error(`Se esperaba = despues de ${varNombre}`);
                            }
                        }
                        // Hecho positivo anidado
                        else if (token.tipo === 'HECHO_POS') {
                            const hechoAnidado = parsearHechoPositivo();
                            instrucciones.push(hechoAnidado);
                        }
                        // Hecho negativo anidado
                        else if (token.tipo === 'HECHO_NEG') {
                            const hechoAnidado = parsearHechoNegativo();
                            instrucciones.push(hechoAnidado);
                        }
                        else {
                            throw new Error(`Instruccion no valida en bloque: ${token.tipo} - ${token.valor}`);
                        }
                    }
                    
                    esperar('LLAVE_DER');
                    return instrucciones;
                }
                
                function parsearHechoPositivo() {
                    consumir('HECHO_POS');
                    const condicion = parsearCondicion();
                    esperar('ENTONCES');
                    const bloque = parsearBloque();
                    return { tipo: 'hecho_positivo', condicion: condicion, bloque: bloque };
                }
                
                function parsearHechoNegativo() {
                    consumir('HECHO_NEG');
                    const condicion = parsearCondicion();
                    esperar('ENTONCES');
                    const bloque = parsearBloque();
                    return { tipo: 'hecho_negativo', condicion: condicion, bloque: bloque };
                }
                
                // Parsear todas las instrucciones del programa
                while (posicion < tokens.length) {
                    const token = tokenActual();
                    if (!token) break;
                    
                    if (token.tipo === 'HECHO_POS') {
                        ast.push(parsearHechoPositivo());
                    } else if (token.tipo === 'HECHO_NEG') {
                        ast.push(parsearHechoNegativo());
                    } else {
                        throw new Error(`Token no esperado al inicio: ${token.tipo} - ${token.valor}`);
                    }
                }
                
                // Mostrar AST de forma legible
                const astLista = document.getElementById('ast-lista');
                if (ast.length === 0) {
                    astLista.innerHTML = '<div class="error">No se genero AST</div>';
                } else {
                    function mostrarAST(items, nivel = 0) {
                        let html = '';
                        const indent = '&nbsp;&nbsp;'.repeat(nivel);
                        for (let i = 0; i < items.length; i++) {
                            const item = items[i];
                            html += `<div class="ast-item" style="margin-left: ${nivel * 15}px;">`;
                            html += `${indent}[${i+1}] <strong>${item.tipo}</strong>`;
                            
                            if (item.condicion) {
                                html += `<br>${indent}&nbsp;&nbsp;Condicion: `;
                                html += `${item.condicion.izquierda.nombre || item.condicion.izquierda.valor} `;
                                html += `${item.condicion.operador} `;
                                html += `${item.condicion.derecha.nombre || item.condicion.derecha.valor}`;
                            }
                            
                            if (item.bloque && item.bloque.length > 0) {
                                html += `<br>${indent}&nbsp;&nbsp;Bloque: ${item.bloque.length} instrucciones`;
                                html += mostrarAST(item.bloque, nivel + 1);
                            }
                            html += `</div>`;
                        }
                        return html;
                    }
                    astLista.innerHTML = mostrarAST(ast);
                }
                
                actualizarEstado('sintactico', 'completado');
                resolve(ast);
                
            } catch (error) {
                console.error("Error en sintactico:", error);
                actualizarEstado('sintactico', 'error', error.message);
                reject(error);
            }
        }, 600);
    });
}

// 3. EJECUCION SEMANTICA  ============================================================
function ejecucionSemantica(ast, calificacion) {
    actualizarEstado('semantico', 'activo');
    
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                const variables = { calificacion: calificacion };
                const salida = [];
                
                function evaluarExpresion(expr) {
                    if (!expr) return 0;
                    if (expr.tipo === 'num') return expr.valor;
                    if (expr.tipo === 'var') {
                        return variables[expr.nombre] !== undefined ? variables[expr.nombre] : 0;
                    }
                    if (expr.tipo === 'string') return expr.valor;
                    return 0;
                }
                
                function evaluarCondicion(cond) {
                    if (!cond) return false;
                    const valIzq = evaluarExpresion(cond.izquierda);
                    const valDer = evaluarExpresion(cond.derecha);
                    
                    switch (cond.operador) {
                        case '>': return valIzq > valDer;
                        case '<': return valIzq < valDer;
                        case '>=': return valIzq >= valDer;
                        case '<=': return valIzq <= valDer;
                        case '==': return valIzq === valDer;
                        case '!=': return valIzq !== valDer;
                        default: return false;
                    }
                }
                
                function ejecutarBloque(bloque) {
                    for (const instr of bloque) {
                        if (instr.tipo === 'mostrar') {
                            const valor = evaluarExpresion(instr.argumento);
                            if (valor !== undefined && valor !== null && valor !== '') {
                                if (salida.length === 0 || salida[salida.length - 1] !== valor) {
                                    salida.push(valor);
                                }
                            }
                        } else if (instr.tipo === 'asignar') {
                            variables[instr.variable] = evaluarExpresion(instr.valor);
                        } else if (instr.tipo === 'hecho_positivo') {
                            if (evaluarCondicion(instr.condicion)) {
                                ejecutarBloque(instr.bloque);
                            }
                        } else if (instr.tipo === 'hecho_negativo') {
                            if (!evaluarCondicion(instr.condicion)) {
                                ejecutarBloque(instr.bloque);
                            }
                        }
                    }
                }
                
                // Ejecutar todas las instrucciones del AST
                for (const instr of ast) {
                    if (instr.tipo === 'hecho_positivo') {
                        if (evaluarCondicion(instr.condicion)) {
                            ejecutarBloque(instr.bloque);
                        }
                    } else if (instr.tipo === 'hecho_negativo') {
                        if (!evaluarCondicion(instr.condicion)) {
                            ejecutarBloque(instr.bloque);
                        }
                    }
                }
                
                const salidaLista = document.getElementById('salida-lista');
                if (salida.length === 0) {
                    salidaLista.innerHTML = '<div class="warning">No hay mensajes de salida</div>';
                } else {
                    salidaLista.innerHTML = salida.map(s => 
                        `<div class="output-item">> ${s}</div>`
                    ).join('');
                }
                
                actualizarEstado('semantico', 'completado');
                resolve({ salida: salida, aprobado: calificacion >= 60 });
                
            } catch (error) {
                console.error("Error en semantico:", error);
                actualizarEstado('semantico', 'error', error.message);
                reject(error);
            }
        }, 600);
    });
}

// GENERAR CODIGO DEL EVALUADO ============================================================
function generarCodigo() {
    return `hecho_positivo (calificacion >= 60) entonces {
    mostrar("APROBADO")
    mostrar("Calificacion: ")
    mostrar(calificacion)
}

hecho_negativo (calificacion >= 60) entonces {
    mostrar("REPROBADO")
    mostrar("Calificacion: ")
    mostrar(calificacion)
}

hecho_positivo (calificacion >= 90) entonces {
    mostrar("Excelente - Mencion Honorifica")
}

hecho_positivo (calificacion >= 70) entonces {
    hecho_positivo (calificacion < 90) entonces {
        mostrar("Buen trabajo")
    }
}

hecho_positivo (calificacion < 60) entonces {
    hecho_positivo (calificacion >= 30) entonces {
        mostrar("Puede recuperar con esfuerzo")
    }
}

hecho_positivo (calificacion < 30) entonces {
    mostrar("Necesita apoyo academico urgente")
}`;
}


// FUNCION PRINCIPAL ============================================================
async function ejecutarAutomata() {
    const nombre = document.getElementById('nombre').value;
    const calificacion = parseFloat(document.getElementById('calificacion').value);
    
    if (isNaN(calificacion) || calificacion < 0 || calificacion > 100) {
        alert('Ingrese una calificacion valida entre 0 y 100');
        return;
    }
    
    // Resetear estados
    ['lexico', 'sintactico', 'semantico'].forEach(paso => {
        const stepElement = document.getElementById(`step-${paso}`);
        const statusElement = document.getElementById(`status-${paso}`);
        if (stepElement) {
            stepElement.classList.remove('active', 'completed');
            statusElement.innerHTML = 'Pendiente';
        }
    });
    
    document.getElementById('resultado-final').innerHTML = '<span style="color: #666;">Procesando...</span>';
    document.getElementById('tokens-lista').innerHTML = '<span style="color: #666;">Esperando analisis lexico...</span>';
    document.getElementById('ast-lista').innerHTML = '<span style="color: #666;">Esperando analisis sintactico...</span>';
    document.getElementById('salida-lista').innerHTML = '<span style="color: #666;">Esperando ejecucion...</span>';
    
    try {
        const codigo = generarCodigo();
        console.log("=== INICIANDO AUTOMATA ===");
        console.log("Codigo a analizar:\n", codigo);
        
        const tokens = await analisisLexico(codigo);
        console.log("Tokens generados:", tokens.length);
        
        const ast = await analisisSintactico(tokens);
        console.log("AST generado:", JSON.stringify(ast, null, 2));
        
        const resultado = await ejecucionSemantica(ast, calificacion);
        console.log("Salida:", resultado.salida);
        
        const resultadoDiv = document.getElementById('resultado-final');
        const estado = resultado.aprobado ? 'APROBADO' : 'REPROBADO';
        const clase = resultado.aprobado ? 'aprobado' : 'reprobado';
        
        resultadoDiv.innerHTML = `
            <div class="${clase}">
                <strong>Alumno: ${nombre}</strong><br>
                Calificacion: ${calificacion} puntos<br>
                Estado: ${estado}
            </div>
        `;
        
        console.log("=== AUTOMATA COMPLETADO ===");
        
    } catch (error) {
        console.error("ERROR:", error);
        document.getElementById('resultado-final').innerHTML = `
            <div class="error">
                ERROR: ${error.message}
            </div>
        `;
    }
}

// Inicializar al cargar la pagina
window.addEventListener('load', () => {
    console.log('Automata listo');
});