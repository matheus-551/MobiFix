"""
Treina o classificador de especialidades do MobiFix.

Modelo: TF-IDF (n-gramas de caracteres) + regressão logística.
Saída: modelo.txt, lido pela API Java (nenhuma dependência de Python em produção).
Depois de treinar, copie modelo.txt para api/src/main/resources/assistente/.

Uso:
    pip install -r requirements.txt
    python treinar.py
"""
import csv
import re
import unicodedata
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split

PASTA = Path(__file__).parent
NGRAM_MIN, NGRAM_MAX = 3, 5


def normalizar(texto: str) -> str:
    """Minúsculas, sem acentos, só letras/números e espaços.
    A API Java DEVE aplicar exatamente a mesma normalização."""
    texto = unicodedata.normalize("NFD", texto.lower())
    texto = "".join(c for c in texto if unicodedata.category(c) != "Mn")
    texto = re.sub(r"[^a-z0-9 ]", " ", texto)
    return re.sub(r"\s+", " ", texto).strip()


def carregar():
    with open(PASTA / "dataset.csv", encoding="utf-8", newline="") as f:
        linhas = list(csv.DictReader(f))
    return [normalizar(l["texto"]) for l in linhas], [l["especialidade"] for l in linhas]


def novo_pipeline():
    vetor = TfidfVectorizer(analyzer="char_wb", ngram_range=(NGRAM_MIN, NGRAM_MAX),
                            sublinear_tf=True, norm="l2")
    clf = LogisticRegression(C=10, max_iter=2000)
    return vetor, clf


def main():
    textos, rotulos = carregar()
    print(f"{len(textos)} frases, {len(set(rotulos))} especialidades\n")

    # Avaliação honesta: validação cruzada (dataset pequeno; um único split seria ruidoso).
    vetor, clf = novo_pipeline()
    from sklearn.pipeline import make_pipeline
    pipe = make_pipeline(vetor, clf)
    previsto = cross_val_predict(pipe, textos, rotulos,
                                 cv=StratifiedKFold(5, shuffle=True, random_state=42))
    print("=== Validação cruzada (5 partes) ===")
    print(classification_report(rotulos, previsto, zero_division=0))
    classes = sorted(set(rotulos))
    print("Matriz de confusão (linhas = real, colunas = previsto):")
    print(classes)
    print(confusion_matrix(rotulos, previsto, labels=classes), "\n")

    # Calibração dos limiares da API (0,30 e 0,60): usa as probabilidades da validação cruzada.
    prob = cross_val_predict(pipe, textos, rotulos, method="predict_proba",
                             cv=StratifiedKFold(5, shuffle=True, random_state=42))
    nomes = np.array(sorted(set(rotulos)))
    melhor = prob.max(axis=1)
    acertou = nomes[prob.argmax(axis=1)] == np.array(rotulos)
    print("=== Calibração dos limiares (validação cruzada) ===")
    for nome, mascara in [("RECOMENDAR (>= 0,60)", melhor >= 0.60),
                          ("CONFIRMAR (0,30 a 0,60)", (melhor >= 0.30) & (melhor < 0.60)),
                          ("ESCOLHER (< 0,30)", melhor < 0.30)]:
        if mascara.sum() == 0:
            print(f"{nome}: 0 frases")
            continue
        print(f"{nome}: {mascara.mean():.0%} das frases, acerto da 1ª opção {acertou[mascara].mean():.0%}")
    top2 = np.argsort(prob, axis=1)[:, ::-1][:, :2]
    acerto_top2 = np.mean([rotulos[i] in nomes[top2[i]] for i in range(len(rotulos))])
    print(f"A resposta certa está entre as 2 primeiras opções em {acerto_top2:.0%} das frases\n")

    # Treino final com todos os dados.
    vetor, clf = novo_pipeline()
    X = vetor.fit_transform(textos)
    clf.fit(X, rotulos)

    # Formato de texto simples lido pela API Java (sem depender de biblioteca JSON).
    # Linhas '#' = cabeçalho; demais: termo<TAB>idf<TAB>coef_classe0<TAB>coef_classe1...
    linhas = [
        f"#ngram\t{NGRAM_MIN}\t{NGRAM_MAX}",
        "#classes\t" + "\t".join(str(c) for c in clf.classes_),
        "#intercepto\t" + "\t".join(repr(float(v)) for v in clf.intercept_),
    ]
    for termo, i in sorted(vetor.vocabulary_.items(), key=lambda par: par[1]):
        coefs = "\t".join(repr(float(clf.coef_[c][i])) for c in range(len(clf.classes_)))
        linhas.append(f"{termo}\t{float(vetor.idf_[i])!r}\t{coefs}")
    destino_txt = PASTA / "modelo.txt"
    destino_txt.write_text("\n".join(linhas) + "\n", encoding="utf-8")
    print(f"Modelo para a API salvo em {destino_txt} ({destino_txt.stat().st_size / 1024:.0f} KB)\n")

    # Teste rápido com frases novas.
    for frase in ["meu carro faz um barulho estranho quando passo em buracos",
                  "o ar não está gelando",
                  "pedal de freio mole",
                  "quero trocar o oleo"]:
        v = vetor.transform([normalizar(frase)])
        prob = clf.predict_proba(v)[0]
        ordem = np.argsort(prob)[::-1][:2]
        print(f"'{frase}' ->", ", ".join(f"{clf.classes_[i]} {prob[i]:.2f}" for i in ordem))


if __name__ == "__main__":
    main()
