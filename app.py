from flask import Flask, render_template, request, jsonify, session
import random
import datetime
import json
import os
from collections import Counter

app = Flask(__name__)
app.secret_key = 'sua_chave_secreta_aqui'  # Mude para uma chave segura em produção

# Armazenamento em memória para histórico (em produção, use um banco de dados)
historico_jogos = []


def gerar_numeros_mega_sena():
    """Gera 6 números aleatórios únicos entre 1 e 60"""
    numeros = random.sample(range(1, 61), 6)
    numeros.sort()
    return numeros


def formatar_numeros(numeros):
    """Formata números com dois dígitos"""
    return [str(num).zfill(2) for num in numeros]


def salvar_jogo(numeros, quantidade_jogos=1):
    """Salva jogo no histórico"""
    jogo = {
        'id': len(historico_jogos) + 1,
        'numeros': numeros,
        'data': datetime.datetime.now().strftime("%d/%m/%Y %H:%M:%S"),
        'quantidade': quantidade_jogos,
        'formatado': '-'.join(formatar_numeros(numeros))
    }
    historico_jogos.append(jogo)

    # Limitar histórico aos últimos 50 jogos
    if len(historico_jogos) > 50:
        historico_jogos.pop(0)

    return jogo


def gerar_estatisticas():
    """Gera estatísticas dos números gerados"""
    if not historico_jogos:
        return None

    todos_numeros = []
    for jogo in historico_jogos:
        todos_numeros.extend(jogo['numeros'])

    contagem = Counter(todos_numeros)

    # Pegar os 10 números mais sorteados
    mais_sorteados = contagem.most_common(10)

    # Pegar os 10 números menos sorteados
    menos_sorteados = contagem.most_common()[-10:]

    return {
        'total_jogos': len(historico_jogos),
        'total_numeros': len(todos_numeros),
        'mais_sorteados': mais_sorteados,
        'menos_sorteados': menos_sorteados,
        'media_por_jogo': len(todos_numeros) / len(historico_jogos)
    }


@app.route('/')
def index():
    """Página principal"""
    return render_template('index.html')


@app.route('/gerar-jogo', methods=['POST'])
def gerar_jogo():
    """Endpoint para gerar um novo jogo"""
    dados = request.get_json()
    quantidade = dados.get('quantidade', 1)

    jogos_gerados = []
    for _ in range(quantidade):
        numeros = gerar_numeros_mega_sena()
        jogo = salvar_jogo(numeros, quantidade)
        jogos_gerados.append({
            'numeros': numeros,
            'formatado': jogo['formatado'],
            'numeros_formatados': formatar_numeros(numeros)
        })

    estatisticas = gerar_estatisticas()

    return jsonify({
        'success': True,
        'jogos': jogos_gerados,
        'estatisticas': estatisticas,
        'quantidade': quantidade
    })


@app.route('/historico')
def obter_historico():
    """Endpoint para obter o histórico de jogos"""
    return jsonify({
        'success': True,
        'historico': historico_jogos[-10:],  # Últimos 10 jogos
        'total': len(historico_jogos)
    })


@app.route('/limpar-historico', methods=['POST'])
def limpar_historico():
    """Endpoint para limpar o histórico"""
    historico_jogos.clear()
    return jsonify({
        'success': True,
        'message': 'Histórico limpo com sucesso!'
    })


@app.route('/gerar-com-frequencia', methods=['POST'])
def gerar_com_frequencia():
    """Gera números baseados em frequência"""
    dados = request.get_json()
    tipo = dados.get('tipo', 'mais')  # 'mais' ou 'menos'

    estatisticas = gerar_estatisticas()

    if not estatisticas:
        # Se não houver histórico, gera normalmente
        numeros = gerar_numeros_mega_sena()
    else:
        if tipo == 'mais':
            # Usa os números mais sorteados
            numeros_sorteados = [num for num, _ in estatisticas['mais_sorteados']]
        else:
            # Usa os números menos sorteados
            numeros_sorteados = [num for num, _ in estatisticas['menos_sorteados']]

        # Seleciona 6 números aleatórios da lista escolhida
        if len(numeros_sorteados) >= 6:
            numeros = random.sample(numeros_sorteados, 6)
            numeros.sort()
        else:
            numeros = gerar_numeros_mega_sena()

    jogo = salvar_jogo(numeros)

    return jsonify({
        'success': True,
        'jogo': {
            'numeros': numeros,
            'formatado': jogo['formatado'],
            'numeros_formatados': formatar_numeros(numeros)
        },
        'tipo': tipo,
        'estatisticas': estatisticas
    })


@app.route('/gerar-personalizado', methods=['POST'])
def gerar_personalizado():
    """Gera números excluindo ou incluindo números específicos"""
    dados = request.get_json()
    excluir = dados.get('excluir', [])
    incluir = dados.get('incluir', [])

    # Converter para inteiros se necessário
    excluir = [int(x) for x in excluir if x.isdigit()]
    incluir = [int(x) for x in incluir if x.isdigit()]

    # Gerar números disponíveis (1-60, excluindo os números a excluir)
    numeros_disponiveis = [num for num in range(1, 61) if num not in excluir]

    # Se números a incluir não estão disponíveis, ajustar
    for num in incluir:
        if num in excluir:
            return jsonify({
                'success': False,
                'message': f'Número {num} está tanto para incluir quanto excluir!'
            })
        if num not in numeros_disponiveis:
            numeros_disponiveis.append(num)

    # Verificar se temos números suficientes
    if len(numeros_disponiveis) < 6:
        return jsonify({
            'success': False,
            'message': 'Não há números suficientes disponíveis!'
        })

    # Começar com os números a incluir
    numeros_selecionados = incluir.copy()

    # Completar com números aleatórios
    numeros_restantes = [num for num in numeros_disponiveis if num not in numeros_selecionados]
    numeros_completar = random.sample(numeros_restantes, 6 - len(numeros_selecionados))

    numeros_selecionados.extend(numeros_completar)
    numeros_selecionados.sort()

    jogo = salvar_jogo(numeros_selecionados)

    return jsonify({
        'success': True,
        'jogo': {
            'numeros': numeros_selecionados,
            'formatado': jogo['formatado'],
            'numeros_formatados': formatar_numeros(numeros_selecionados)
        },
        'excluidos': excluir,
        'incluidos': incluir
    })


if __name__ == '__main__':
    app.run(debug=True, port=5000)