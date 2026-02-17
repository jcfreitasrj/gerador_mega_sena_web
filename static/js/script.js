document.addEventListener('DOMContentLoaded', function() {
    // Elementos DOM
    const btnGerar = document.getElementById('btnGerar');
    const btnMaisSorteados = document.getElementById('btnMaisSorteados');
    const btnMenosSorteados = document.getElementById('btnMenosSorteados');
    const btnPersonalizado = document.getElementById('btnPersonalizado');
    const btnGerarPersonalizado = document.getElementById('btnGerarPersonalizado');
    const btnLimparHistorico = document.getElementById('btnLimparHistorico');
    const btnFecharModal = document.getElementById('btnFecharModal');
    const btnCopiar = document.getElementById('btnCopiar');
    const btnNovoJogo = document.getElementById('btnNovoJogo');
    const quantidadeSelect = document.getElementById('quantidade');
    const resultadosContainer = document.getElementById('resultados');
    const estatisticasDiv = document.getElementById('estatisticas');
    const historicoLista = document.getElementById('historicoLista');
    const painelPersonalizado = document.getElementById('painelPersonalizado');
    const modalResultado = document.getElementById('modalResultado');
    const modalBody = document.getElementById('modalBody');
    const incluirNumerosInput = document.getElementById('incluirNumeros');
    const excluirNumerosInput = document.getElementById('excluirNumeros');

    // Estado da aplicação
    let ultimoJogoGerado = null;

    // Inicialização
    carregarHistorico();

    // Event Listeners
    btnGerar.addEventListener('click', gerarJogoNormal);
    btnMaisSorteados.addEventListener('click', () => gerarComFrequencia('mais'));
    btnMenosSorteados.addEventListener('click', () => gerarComFrequencia('menos'));
    btnPersonalizado.addEventListener('click', togglePainelPersonalizado);
    btnGerarPersonalizado.addEventListener('click', gerarJogoPersonalizado);
    btnLimparHistorico.addEventListener('click', limparHistorico);
    btnFecharModal.addEventListener('click', fecharModal);
    btnCopiar.addEventListener('click', copiarNumeros);
    btnNovoJogo.addEventListener('click', () => {
        fecharModal();
        gerarJogoNormal();
    });

    // Fechar modal clicando fora
    modalResultado.addEventListener('click', (e) => {
        if (e.target === modalResultado) {
            fecharModal();
        }
    });

    // Função para gerar jogo normal
    async function gerarJogoNormal() {
        const quantidade = parseInt(quantidadeSelect.value);
        mostrarCarregamento();

        try {
            const response = await fetch('/gerar-jogo', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ quantidade })
            });

            const data = await response.json();

            if (data.success) {
                exibirResultados(data.jogos);
                exibirEstatisticas(data.estatisticas);
                carregarHistorico();

                // Mostrar modal apenas para um jogo
                if (quantidade === 1) {
                    ultimoJogoGerado = data.jogos[0];
                    mostrarModalResultado(ultimoJogoGerado);
                }
            }
        } catch (error) {
            console.error('Erro:', error);
            mostrarErro('Erro ao gerar números. Tente novamente.');
        }
    }

    // Função para gerar com base em frequência
    async function gerarComFrequencia(tipo) {
        mostrarCarregamento();

        try {
            const response = await fetch('/gerar-com-frequencia', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ tipo })
            });

            const data = await response.json();

            if (data.success) {
                const jogos = [data.jogo];
                exibirResultados(jogos);
                exibirEstatisticas(data.estatisticas);
                carregarHistorico();

                ultimoJogoGerado = data.jogo;
                mostrarModalResultado(ultimoJogoGerado);
            }
        } catch (error) {
            console.error('Erro:', error);
            mostrarErro('Erro ao gerar números. Tente novamente.');
        }
    }

    // Função para gerar jogo personalizado
    async function gerarJogoPersonalizado() {
        const incluir = incluirNumerosInput.value.split(',').map(n => n.trim()).filter(n => n);
        const excluir = excluirNumerosInput.value.split(',').map(n => n.trim()).filter(n => n);

        if (incluir.length > 6) {
            mostrarErro('Você pode incluir no máximo 6 números!');
            return;
        }

        mostrarCarregamento();

        try {
            const response = await fetch('/gerar-personalizado', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ incluir, excluir })
            });

            const data = await response.json();

            if (data.success) {
                const jogos = [data.jogo];
                exibirResultados(jogos);
                carregarHistorico();

                ultimoJogoGerado = data.jogo;
                mostrarModalResultado(ultimoJogoGerado);
            } else {
                mostrarErro(data.message);
            }
        } catch (error) {
            console.error('Erro:', error);
            mostrarErro('Erro ao gerar números. Tente novamente.');
        }
    }

    // Função para exibir resultados
    function exibirResultados(jogos) {
        resultadosContainer.innerHTML = '';

        jogos.forEach((jogo, index) => {
            const jogoDiv = document.createElement('div');
            jogoDiv.className = 'numeros-jogo bounce-in';
            jogoDiv.style.animationDelay = `${index * 0.1}s`;

            const titulo = jogos.length > 1 ? `Jogo ${index + 1}` : 'Seus Números da Sorte';

            jogoDiv.innerHTML = `
                <h4><i class="fas fa-lucky"></i> ${titulo}</h4>
                <div class="numeros-container">
                    ${jogo.numeros_formatados.map(num =>
                        `<div class="numero-bola">${num}</div>`
                    ).join('')}
                </div>
                <p style="margin-top: 15px; color: #666; font-size: 0.9rem;">
                    <i class="far fa-clock"></i> Gerado em: ${new Date().toLocaleTimeString()}
                </p>
            `;

            resultadosContainer.appendChild(jogoDiv);
        });
    }

    // Função para exibir estatísticas
    function exibirEstatisticas(estatisticas) {
        if (!estatisticas) {
            estatisticasDiv.innerHTML = `
                <h3><i class="fas fa-chart-bar"></i> Estatísticas</h3>
                <div class="stats-content">
                    <p>Gere mais números para ver estatísticas detalhadas</p>
                </div>
            `;
            return;
        }

        let maisSorteadosHTML = '';
        if (estatisticas.mais_sorteados && estatisticas.mais_sorteados.length > 0) {
            maisSorteadosHTML = `
                <div class="stat-item">
                    <div class="stat-value">${estatisticas.mais_sorteados[0][0]}</div>
                    <div class="stat-label">Mais Sorteado</div>
                    <small>${estatisticas.mais_sorteados[0][1]} vezes</small>
                </div>
            `;
        }

        estatisticasDiv.innerHTML = `
            <h3><i class="fas fa-chart-bar"></i> Estatísticas</h3>
            <div class="stats-grid">
                <div class="stat-item">
                    <div class="stat-value">${estatisticas.total_jogos}</div>
                    <div class="stat-label">Total de Jogos</div>
                </div>
                <div class="stat-item">
                    <div class="stat-value">${estatisticas.total_numeros}</div>
                    <div class="stat-label">Números Sorteados</div>
                </div>
                ${maisSorteadosHTML}
                <div class="stat-item">
                    <div class="stat-value">${estatisticas.media_por_jogo.toFixed(1)}</div>
                    <div class="stat-label">Média por Jogo</div>
                </div>
            </div>
        `;
    }

    // Função para carregar histórico
    async function carregarHistorico() {
        try {
            const response = await fetch('/historico');
            const data = await response.json();

            if (data.success) {
                atualizarHistoricoUI(data.historico, data.total);
            }
        } catch (error) {
            console.error('Erro ao carregar histórico:', error);
        }
    }

    // Função para atualizar interface do histórico
    function atualizarHistoricoUI(historico, total) {
        if (total === 0) {
            historicoLista.innerHTML = '<p class="empty">Nenhum jogo gerado ainda</p>';
            return;
        }

        historicoLista.innerHTML = historico.map(jogo => `
            <div class="historico-item">
                <div class="historico-info">
                    <span class="historico-data">${jogo.data}</span>
                    <span>Jogo #${jogo.id}</span>
                </div>
                <div class="historico-numeros">
                    ${jogo.numeros.map(num =>
                        `<span class="historico-numero">${num.toString().padStart(2, '0')}</span>`
                    ).join('')}
                </div>
            </div>
        `).join('');
    }

    // Função para limpar histórico
    async function limparHistorico() {
        if (!confirm('Tem certeza que deseja limpar todo o histórico?')) {
            return;
        }

        try {
            const response = await fetch('/limpar-historico', {
                method: 'POST'
            });

            const data = await response.json();

            if (data.success) {
                historicoLista.innerHTML = '<p class="empty">Nenhum jogo gerado ainda</p>';
                exibirEstatisticas(null);
                mostrarMensagem('Histórico limpo com sucesso!', 'success');
            }
        } catch (error) {
            console.error('Erro:', error);
            mostrarErro('Erro ao limpar histórico.');
        }
    }

    // Função para mostrar modal de resultado
    function mostrarModalResultado(jogo) {
        modalBody.innerHTML = `
            <div class="numeros-container" style="justify-content: center; margin: 20px 0;">
                ${jogo.numeros_formatados.map(num =>
                    `<div class="numero-bola" style="width: 60px; height: 60px; font-size: 1.5rem;">${num}</div>`
                ).join('')}
            </div>
            <p style="font-size: 1.2rem; margin: 20px 0; color: #2c3e50;">
                <strong>${jogo.formatado}</strong>
            </p>
            <p style="color: #666; margin-bottom: 20px;">
                <i class="fas fa-info-circle"></i> Copie estes números para seu volante da Mega-Sena!
            </p>
        `;

        modalResultado.classList.add('active');
    }

    // Função para fechar modal
    function fecharModal() {
        modalResultado.classList.remove('active');
    }

    // Função para copiar números
    async function copiarNumeros() {
        if (!ultimoJogoGerado) return;

        try {
            await navigator.clipboard.writeText(ultimoJogoGerado.formatado);
            mostrarMensagem('Números copiados para a área de transferência!', 'success');

            // Animação de confirmação
            btnCopiar.innerHTML = '<i class="fas fa-check"></i> Copiado!';
            btnCopiar.style.background = '#28a745';

            setTimeout(() => {
                btnCopiar.innerHTML = '<i class="far fa-copy"></i> Copiar Números';
                btnCopiar.style.background = '';
            }, 2000);
        } catch (error) {
            console.error('Erro ao copiar:', error);
            mostrarErro('Não foi possível copiar os números.');
        }
    }

    // Função para alternar painel personalizado
    function togglePainelPersonalizado() {
        const isVisible = painelPersonalizado.style.display !== 'none';
        painelPersonalizado.style.display = isVisible ? 'none' : 'block';

        // Animação
        if (!isVisible) {
            painelPersonalizado.style.animation = 'modalSlideIn 0.3s ease';
        }
    }

    // Função para mostrar carregamento
    function mostrarCarregamento() {
        resultadosContainer.innerHTML = `
            <div class="placeholder">
                <div class="spinner" style="
                    width: 50px;
                    height: 50px;
                    border: 5px solid #f3f3f3;
                    border-top: 5px solid #ff6600;
                    border-radius: 50%;
                    animation: spin 1s linear infinite;
                    margin: 0 auto 20px;
                "></div>
                <p>Gerando seus números da sorte...</p>
            </div>
        `;

        // Adicionar animação de spin
        const style = document.createElement('style');
        style.innerHTML = `
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
    }

    // Função para mostrar mensagem de erro
    function mostrarErro(mensagem) {
        resultadosContainer.innerHTML = `
            <div class="placeholder">
                <i class="fas fa-exclamation-triangle fa-3x" style="color: #dc3545;"></i>
                <p style="color: #dc3545; margin-top: 15px;">${mensagem}</p>
                <button class="btn-primary" onclick="location.reload()" style="margin-top: 15px;">
                    <i class="fas fa-redo"></i> Tentar Novamente
                </button>
            </div>
        `;
    }

    // Função para mostrar mensagem de sucesso
    function mostrarMensagem(mensagem, tipo = 'success') {
        // Criar elemento de mensagem
        const mensagemDiv = document.createElement('div');
        mensagemDiv.className = `mensagem-flutuante ${tipo}`;
        mensagemDiv.innerHTML = `
            <i class="fas fa-${tipo === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            <span>${mensagem}</span>
        `;

        // Estilos
        mensagemDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${tipo === 'success' ? '#28a745' : '#dc3545'};
            color: white;
            padding: 15px 25px;
            border-radius: 10px;
            display: flex;
            align-items: center;
            gap: 10px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.2);
            z-index: 1000;
            animation: slideInRight 0.3s ease;
        `;

        document.body.appendChild(mensagemDiv);

        // Remover após 3 segundos
        setTimeout(() => {
            mensagemDiv.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                document.body.removeChild(mensagemDiv);
            }, 300);
        }, 3000);

        // Adicionar animações
        const style = document.createElement('style');
        style.innerHTML = `
            @keyframes slideInRight {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
            @keyframes slideOutRight {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(100%);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }

    // Tecla ESC fecha modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalResultado.classList.contains('active')) {
            fecharModal();
        }
    });

    // Gerar um jogo automaticamente ao carregar a página (opcional)
    // setTimeout(gerarJogoNormal, 1000);
});