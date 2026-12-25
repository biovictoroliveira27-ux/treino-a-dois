// Terceira leva do banco. Campos: id | nome | grupo | secundário | aparelho | padrão | unidade | gestação | instrução
// gestação: "!" = não sugerir; número = última fase em que ainda é sugerido (ver pregnancy.ts); vazio = todas
export const RAW3 = `
supino-guilhotina|Supino com pegada aberta|peito|Ombro|Barra|supino|kg|!|Mãos um palmo além do normal. Barra desce na parte alta do peito, com carga menor.
supino-pausa|Supino reto com pausa no peito|peito|Tríceps|Barra|supino|kg|!|Encoste e segure 1 segundo, sem relaxar. Suba forte.
supino-maquina-unilateral|Supino na máquina com um braço|peito|Core, tríceps|Máquina|supino|kg||Um lado por vez, tronco parado no encosto.
supino-maquina-neutra|Supino na máquina com pegada neutra|peito|Tríceps|Máquina|supino|kg||Palmas frente a frente. Costuma aliviar o ombro.
supino-inclinado-neutro|Supino inclinado com halteres em pegada neutra|peito|Ombro, tríceps|Halteres|supino-inc|kg|2|Banco a 30°, palmas frente a frente do começo ao fim.
supino-inclinado-unilateral|Supino inclinado com um halter|peito|Core, ombro|Halteres|supino-inc|kg|!|Um braço trabalha e a barriga impede o corpo de girar.
supino-inclinado-polia|Supino inclinado na polia|peito|Ombro, tríceps|Polia|supino-inc|br|2|Banco entre as polias. Empurre para cima aproximando as mãos.
supino-declinado-halteres|Supino declinado com halteres|peito|Tríceps|Halteres|supino|kg|!|Prenda bem os pés. Halteres descem ao lado da parte baixa do peito.
supino-declinado-maquina|Supino declinado na máquina|peito|Tríceps|Máquina|supino|kg|2|Empurre para a frente e um pouco para baixo. Ombros longe das orelhas.
supino-landmine|Supino landmine em pé|peito|Ombro, tríceps|Barra|supino-inc|kg|3|Ponta da barra na altura do peito. Empurre em arco, para cima e à frente.
supino-landmine-duplo|Landmine press com as duas mãos|peito|Ombro, tríceps|Barra|supino-inc|kg|3|Mãos juntas na ponta da barra. Aperte o peito no final.
svend-press|Svend press com anilha|peito|Ombro|Anilha|crucifixo|kg||Aperte a anilha entre as mãos e estenda os braços à frente.
peck-deck-unilateral|Voador com um braço|peito|Core|Máquina|crucifixo|kg||Feche um lado por vez, sem girar o tronco.
cross-unilateral|Cross-over com um braço|peito|Core|Polia|crucifixo|br|3|Leve a mão até passar da linha do meio do corpo.
cross-sentado|Crucifixo na polia, sentado|peito|Ombro|Polia|crucifixo|br||Banco com encosto entre as polias. Abrace à frente.
crucifixo-polia-inclinado|Crucifixo inclinado na polia|peito|Ombro|Polia|crucifixo|br|2|Banco a 30° e polias baixas. Movimento em arco.
crucifixo-chao|Crucifixo no chão|peito|Ombro|Halteres|crucifixo|kg|!|O chão protege o ombro no fim da descida.
crucifixo-elastico|Crucifixo em pé com elástico|peito|Ombro|Elástico|crucifixo|reps||Elástico preso atrás, na altura do peito. Feche devagar.
flexao-arqueiro|Flexão arqueiro|peito|Tríceps, core|Peso do corpo|flexao|reps|!|O peso vai para um braço enquanto o outro se estica.
flexao-hindu|Flexão hindu|peito|Ombro, tríceps|Peso do corpo|flexao|reps|!|Mergulhe para a frente em arco e volte pelo mesmo caminho.
flexao-anilha|Flexão de braço com anilha nas costas|peito|Tríceps|Anilha|flexao|kg|!|Peça para alguém posicionar a anilha entre as escápulas.
flexao-deficit|Flexão com as mãos em apoios|peito|Tríceps|Peso do corpo|flexao|reps|!|Apoios altos deixam o peito descer além das mãos.
flexao-smith|Flexão inclinada na barra do Smith|peito|Tríceps|Smith|flexao|reps|3|Quanto mais alta a barra, mais fácil. Corpo em linha.
flexao-trx|Flexão na fita suspensa|peito|Core, tríceps|Fita|flexao|reps|!|Fitas paralelas. Controle a tremida com a barriga.
flexao-aberta|Flexão de braço aberta|peito|Ombro|Peso do corpo|flexao|reps|!|Mãos bem além dos ombros. Mais peito, menos tríceps.
flexao-pausa|Flexão com pausa embaixo|peito|Tríceps, core|Peso do corpo|flexao|reps|!|Segure 2 segundos perto do chão e suba.
flexao-bola|Flexão com as mãos na bola|peito|Core, tríceps|Bola|flexao|reps|!|Mãos firmes nas laterais da bola. Desça pouco no começo.
puxada-neutra-media|Puxada neutra na largura dos ombros|costas|Bíceps|Polia|puxada|br||Cotovelos descem à frente do corpo, rentes às costelas.
puxada-barra-v|Puxada com barra V|costas|Bíceps|Polia|puxada|br||Incline levemente para trás e puxe até o alto do peito.
puxada-pausa|Puxada com pausa embaixo|costas|Bíceps|Polia|puxada|br||Segure 2 segundos com a barra perto do peito.
puxada-ajoelhada|Puxada unilateral ajoelhada|costas|Bíceps, core|Polia|puxada|br|3|De joelhos, alongue bem em cima e leve o cotovelo ao quadril.
puxada-cruzada|Puxada cruzada na polia|costas|Bíceps|Polia|puxada|br||Uma polia em cada mão, cabos cruzados. Cotovelos descem para trás.
puxada-corda|Puxada com corda|costas|Bíceps|Polia|puxada|br||A corda permite abrir as mãos no final.
puxada-supinada-aberta|Puxada na barra com pegada mista|costas|Bíceps|Polia|puxada|br||Troque a mão que fica para cima a cada série.
barra-neutra|Barra fixa com pegada neutra|costas|Bíceps|Barra fixa|puxada|reps|!|Palmas frente a frente. Costuma ser a mais confortável para o ombro.
barra-aberta|Barra fixa com pegada aberta|costas|Bíceps|Barra fixa|puxada|reps|!|Peito em direção à barra, sem balanço.
barra-elastico|Barra fixa com ajuda do elástico|costas|Bíceps|Barra fixa|puxada|reps|!|Elástico no joelho ou no pé. Troque por um mais fino conforme evoluir.
barra-carga|Barra fixa com carga|costas|Bíceps|Barra fixa|puxada|kg|!|Só depois de fazer 10 limpas sem peso. Desça por completo.
barra-comando|Barra fixa comando|costas|Bíceps, core|Barra fixa|puxada|reps|!|Mãos uma à frente da outra. Alterne o lado da cabeça.
barra-escapular|Ativação de escápulas na barra|costas|Trapézio|Barra fixa|puxada|reps|!|Braços retos. Só os ombros descem e sobem.
barra-isometria|Segurar no alto da barra|costas|Bíceps|Barra fixa|puxada|s|!|Queixo acima da barra, respiração solta.
remada-neutra-aberta|Remada baixa com pegada neutra aberta|costas|Bíceps|Polia|remada|br||Barra longa neutra. Cotovelos a 45° do tronco.
remada-baixa-supinada|Remada baixa supinada|costas|Bíceps|Polia|remada|br||Palmas para cima, cotovelos rentes. Pausa atrás.
remada-corda|Remada na polia com corda|costas|Posterior de ombro|Polia|remada|br||Puxe até a corda abrir ao lado do tronco.
remada-em-pe-polia|Remada em pé na polia|costas|Core, bíceps|Polia|remada|br||Joelhos macios e tronco alto. Puxe para o umbigo.
remada-meio-ajoelhada|Remada unilateral meio ajoelhada|costas|Core, bíceps|Polia|remada|br|3|Um joelho no chão. O tronco não gira.
remada-maquina-unilateral|Remada na máquina com um braço|costas|Bíceps|Máquina|remada|kg|1|Peito no apoio. Puxe um lado por vez.
remada-alta-maquina|Remada alta articulada|costas|Bíceps|Máquina|remada|kg|1|Puxe de cima para baixo, levando o cotovelo para trás.
remada-t|Remada T com peito apoiado|costas|Bíceps|Máquina|remada|kg|!|Peito colado no apoio. Puxe sem tirar o corpo.
remada-seal|Remada deitada no banco alto|costas|Bíceps|Barra|remada|kg|!|Deitado de bruços num banco alto. Sem ajuda da lombar.
remada-meadows|Remada meadows|costas|Posterior de ombro|Barra|remada|kg|!|Barra no landmine. Puxe pela ponta, cotovelo alto.
remada-landmine|Remada landmine com um braço|costas|Bíceps|Barra|remada|kg|!|Um pé à frente, tronco inclinado, puxe rente ao corpo.
remada-kroc|Remada com halter pesado|costas|Antebraço, bíceps|Halteres|remada|kg|!|Muitas repetições com carga alta e um pouco de impulso.
remada-kettlebell|Remada com kettlebell|costas|Bíceps|Kettlebell|remada|kg|2|Mão apoiada no banco. Cotovelo passa rente às costelas.
remada-renegada|Remada renegada|costas|Core|Halteres|remada|kg|!|Prancha com as mãos nos halteres. Puxe sem girar o quadril.
remada-trx|Remada na fita suspensa|costas|Bíceps, core|Fita|remada|reps|3|Quanto mais inclinado, mais difícil. Corpo reto.
remada-elastico-pe|Remada em pé com elástico|costas|Bíceps|Elástico|remada|reps||Elástico preso à frente. Junte as escápulas.
remada-elastico-unilateral|Remada com elástico, um braço|costas|Core, bíceps|Elástico|remada|reps||Resista à rotação do tronco enquanto puxa.
pulldown-unilateral-reto|Pullover na polia com um braço|costas|Tríceps|Polia|pullover|br|3|Braço quase reto, mão vai do alto até a coxa.
pullover-elastico|Pullover em pé com elástico|costas|Tríceps|Elástico|pullover|reps|3|Elástico preso no alto. Braços quase retos até as coxas.
pullover-cruzado|Pullover deitado no banco com halter|costas|Peito|Halteres|pullover|kg|!|Só as escápulas no banco. Alongue as costas atrás da cabeça.
encolhimento-maquina|Encolhimento na máquina|costas|Trapézio|Máquina|trapezio|kg||Suba os ombros reto e segure 1 segundo.
encolhimento-polia|Encolhimento na polia|costas|Trapézio|Polia|trapezio|br||Tensão constante. Não gire os ombros.
encolhimento-inclinado|Encolhimento no banco inclinado|costas|Trapézio|Halteres|trapezio|kg|!|Peito no banco. Puxe as escápulas para trás e para cima.
remada-ytw|Y, T e W no banco inclinado|costas|Ombro|Halteres|postura|reps|!|Peito no banco. Faça cada letra com os braços, bem leve.
extensao-lombar-maquina|Extensão lombar na máquina|costas|Glúteo|Máquina|lombar|kg|!|Movimento curto e lento. Não passe da linha do tronco.
hiperextensao-reversa|Hiperextensão reversa|costas|Glúteo, posterior|Banco|lombar|reps|!|Tronco apoiado, pernas sobem até a linha do corpo.
agachamento-low-bar|Agachamento com barra baixa|quadriceps|Glúteo, posterior|Barra|agachamento|kg|!|Barra sobre as escápulas. Tronco inclina um pouco mais.
agachamento-caixa|Agachamento na caixa com barra|quadriceps|Glúteo|Barra|agachamento|kg|!|Sente com controle, pausa curta e suba.
agachamento-zercher|Agachamento zercher|quadriceps|Core, glúteo|Barra|agachamento|kg|!|Barra na dobra dos cotovelos. Tronco alto.
agachamento-halteres|Agachamento com halteres ao lado do corpo|quadriceps|Glúteo|Halteres|agachamento|kg|2|Halteres parados ao lado do corpo. Peito aberto.
agachamento-halteres-frontal|Agachamento frontal com halteres|quadriceps|Core, glúteo|Halteres|agachamento|kg|!|Halteres nos ombros, cotovelos altos.
agachamento-kettlebell|Agachamento goblet com kettlebell|quadriceps|Glúteo|Kettlebell|agachamento|kg|2|Segure pelas laterais, junto ao peito.
agachamento-frontal-smith|Agachamento frontal no Smith|quadriceps|Core|Smith|agachamento|kg|!|Barra na frente dos ombros. Desça reto.
agachamento-v-squat|Agachamento V-squat|quadriceps|Glúteo|Máquina|agachamento|kg|!|Costas no apoio. Pés no meio da plataforma.
agachamento-trx|Agachamento segurando a fita|quadriceps|Glúteo|Fita|agachamento|reps|4|A fita ajuda no equilíbrio. Sente para trás.
agachamento-apoio|Agachamento segurando na barra ou no espaldar|quadriceps|Glúteo|Peso do corpo|agachamento|reps|4|Mãos no apoio o tempo todo. Desça até onde for confortável.
agachamento-banco-halter|Agachamento até o banco com halter|quadriceps|Glúteo|Halteres|agachamento|kg|3|Toque no banco e suba. Halter junto ao peito ou entre as pernas.
agachamento-pistol-banco|Agachamento com uma perna no banco|quadriceps|Glúteo|Peso do corpo|agachamento|reps|!|Sente no banco com uma perna só, sem despencar.
agachamento-pulso|Agachamento com pulsos|quadriceps|Glúteo|Peso do corpo|agachamento|reps|!|Fique embaixo e faça movimentos curtos.
agachamento-5010|Agachamento lento (5 segundos)|quadriceps|Glúteo|Barra|agachamento|kg|!|Conte 5 segundos na descida. Use bem menos carga.
agachamento-sumo-kettlebell|Agachamento sumô com kettlebell|quadriceps|Adutores, glúteo|Kettlebell|agachamento|kg|3|Pés afastados, pontas para fora, peso entre as pernas.
agachamento-parede-bola|Agachamento na parede com bola|quadriceps|Glúteo|Bola|agachamento|reps|4|Bola entre as costas e a parede. Ela guia a descida.
leg-pes-altos|Leg press com pés altos|quadriceps|Glúteo, posterior|Máquina|leg|kg|1|Pés no alto da plataforma: mais glúteo e posterior.
leg-pes-afastados|Leg press com pés afastados|quadriceps|Adutores, glúteo|Máquina|leg|kg|1|Pontas dos pés para fora, joelhos acompanham.
leg-vertical|Leg press vertical|quadriceps|Glúteo|Máquina|leg|kg|!|Quadril colado no apoio durante toda a descida.
leg-horizontal-unilateral|Leg press horizontal com uma perna|quadriceps|Glúteo|Máquina|leg|kg|3|Uma perna por vez, sem travar o joelho.
extensora-pausa|Cadeira extensora com pausa em cima|quadriceps||Máquina|extensora|kg||Segure 3 segundos com a perna estendida.
extensora-isometria|Cadeira extensora parada (isometria)|quadriceps||Máquina|extensora|s||Trave a carga no meio do caminho e segure.
extensora-polia|Extensão de joelho na polia|quadriceps||Polia|extensora|br|3|Sentado de costas para a polia, tornozeleira no pé.
afundo-barra|Afundo com barra|quadriceps|Glúteo|Barra|afundo|kg|!|Passo firme, tronco alto, joelho de trás desce reto.
afundo-landmine|Afundo landmine|quadriceps|Glúteo, core|Barra|afundo|kg|!|A ponta da barra ajuda no equilíbrio.
afundo-deficit|Afundo para trás em cima do degrau|quadriceps|Glúteo|Halteres|afundo|kg|!|Pé da frente no degrau aumenta a amplitude.
afundo-cruzado|Afundo cruzado (curtsy)|quadriceps|Glúteo|Halteres|afundo|kg|!|A perna passa por trás em diagonal. Desça controlando.
afundo-goblet|Afundo com halter no peito|quadriceps|Glúteo, core|Halteres|afundo|kg|!|Um halter só, junto ao peito.
afundo-elevado|Afundo com o pé da frente elevado|quadriceps|Glúteo|Halteres|afundo|kg|!|Anilha sob o pé da frente. Desça fundo.
afundo-salto|Afundo com salto|quadriceps|Glúteo|Peso do corpo|afundo|reps|!|Troque as pernas no ar e aterrisse macio.
bulgaro-smith|Búlgaro no Smith|quadriceps|Glúteo|Smith|afundo|kg|!|O trilho dá estabilidade. Pé de trás no banco.
bulgaro-polia|Búlgaro na polia|quadriceps|Glúteo|Polia|afundo|br|!|Cabo na mão do lado de trás. Desça reto.
passada-barra|Passada com barra|quadriceps|Glúteo|Barra|afundo|kg|!|Espaço livre à frente. Passos firmes.
passada-tras|Passada andando para trás|quadriceps|Glúteo|Peso do corpo|afundo|reps|!|Olhe o caminho antes. Passos curtos.
step-up-lateral|Subida lateral no banco|quadriceps|Glúteo|Halteres|afundo|kg|!|Suba de lado, sem impulso da perna de baixo.
step-baixo|Subida em degrau baixo com apoio|quadriceps|Glúteo|Peso do corpo|afundo|reps|2|Degrau de 10 a 15 cm e uma mão no apoio.
descida-degrau|Descida controlada do degrau|quadriceps|Glúteo|Peso do corpo|extensora|reps|!|Desça em 4 segundos até tocar o calcanhar.
sissy-maquina|Agachamento sissy na máquina|quadriceps||Máquina|extensora|kg|!|Pés presos. Joelhos avançam e o tronco vai reto para trás.
extensao-nordica-reversa|Nórdica reversa|quadriceps|Core|Peso do corpo|extensora|reps|!|De joelhos, incline o corpo reto para trás e volte.
isometria-agachamento|Agachamento parado (isometria)|quadriceps|Glúteo|Peso do corpo|extensora|s|3|Segure na altura confortável, com um apoio por perto.
copenhagen|Prancha copenhagen|quadriceps|Adutores, core|Banco|aducao|s|!|Perna de cima no banco. Quadril alinhado.
adutora-elastico|Adução de quadril com elástico|quadriceps|Adutores|Elástico|aducao|reps|3|Elástico no tornozelo. Perna cruza à frente da outra.
adutora-bola|Apertar a bola entre os joelhos|quadriceps|Adutores|Bola|aducao|reps||Sentada, aperte a bola 3 segundos e solte.
treno-empurrar|Empurrar o trenó|quadriceps|Glúteo, panturrilha|Trenó|leg|kg|!|Braços firmes, passos curtos e fortes.
bicicleta-sprint|Tiro na bicicleta|quadriceps|Glúteo|Bicicleta|leg|s|!|Carga alta e velocidade máxima. Recupere por completo.
stiff-kettlebell|Stiff com kettlebell|posterior|Glúteo|Kettlebell|dobradica|kg|2|Peso entre os pés. Quadril para trás, coluna reta.
stiff-pes-elevados|Stiff com a ponta dos pés elevada|posterior|Glúteo|Halteres|dobradica|kg|!|Anilha fina sob os dedos. Alonga mais o posterior.
stiff-b|Stiff com uma perna de apoio (B-stance)|posterior|Glúteo|Halteres|dobradica|kg|2|Pé de trás só na ponta. O peso fica na perna da frente.
stiff-landmine|Stiff landmine com uma perna|posterior|Glúteo|Barra|dobradica|kg|!|A ponta da barra ajuda a equilibrar.
stiff-polia-unilateral|Stiff na polia com uma perna|posterior|Glúteo|Polia|dobradica|br|!|Segure num apoio. Quadril sem abrir.
terra-parcial|Levantamento terra parcial|posterior|Costas, glúteo|Barra|dobradica|kg|!|Barra apoiada na altura do joelho.
terra-halteres|Levantamento terra com halteres|posterior|Glúteo, costas|Halteres|dobradica|kg|2|Halteres ao lado das pernas. Empurre o chão.
terra-kettlebell|Levantamento terra com kettlebell|posterior|Glúteo|Kettlebell|dobradica|kg|2|Peso entre os pés. Peito alto e coluna firme.
terra-deficit|Levantamento terra em déficit|posterior|Costas, glúteo|Barra|dobradica|kg|!|Pés numa anilha. Só se a lombar ficar neutra.
terra-smith|Levantamento terra no Smith|posterior|Glúteo|Smith|dobradica|kg|!|Trilho fixo. Bom para aprender o movimento.
bom-dia-halter|Bom dia com halter no peito|posterior|Lombar|Halteres|dobradica|kg|2|Halter abraçado. Quadril para trás com a coluna reta.
bom-dia-elastico|Bom dia com elástico|posterior|Glúteo|Elástico|dobradica|reps|3|Elástico sob os pés e atrás do pescoço. Leve.
flexora-sentada-unilateral|Cadeira flexora com uma perna|posterior||Máquina|flexora|kg||Uma perna por vez. Volta em 3 segundos.
flexora-sentada-pausa|Cadeira flexora com pausa|posterior||Máquina|flexora|kg||Segure 2 segundos com o joelho dobrado.
flexora-elastico|Flexão de joelho com elástico|posterior||Elástico|flexora|reps||Em pé com apoio ou sentada. Calcanhar em direção ao glúteo.
flexora-halter|Flexora deitada com halter entre os pés|posterior||Halteres|flexora|kg|!|Halter preso entre os pés. Suba até 90°.
flexora-trx|Flexora na fita suspensa|posterior|Glúteo, core|Fita|flexora|reps|!|Quadril alto. Puxe os calcanhares.
flexora-bola-uni|Flexora na bola com uma perna|posterior|Glúteo|Bola|flexora|reps|!|Só depois de dominar a versão com as duas.
nordica-assistida|Nórdica com ajuda do elástico|posterior||Elástico|flexora|reps|!|Elástico segura parte do peso na descida.
ponte-pes-longe|Ponte com os pés longe|posterior|Glúteo|Peso do corpo|flexora|reps|!|Pés mais longe do quadril: mais posterior de coxa.
swing-uni|Swing com um braço|posterior|Glúteo, core|Kettlebell|dobradica|kg|!|Quadril explode, tronco não gira.
elevacao-pelvica-pausa|Elevação pélvica com pausa|gluteo|Posterior|Barra|gluteo-forca|kg|!|Segure 3 segundos no alto em cada repetição.
elevacao-pelvica-elastico|Elevação pélvica com elástico nos joelhos|gluteo|Posterior|Elástico|gluteo-forca|reps|!|Empurre os joelhos para fora enquanto sobe.
elevacao-pelvica-smith|Elevação pélvica no Smith|gluteo|Posterior|Smith|gluteo-forca|kg|!|Barra sobre o quadril com proteção. Trilho estável.
elevacao-pelvica-extensora|Elevação pélvica na cadeira extensora|gluteo|Posterior|Máquina|gluteo-forca|kg|!|O rolo fica sobre o quadril. Costas no banco.
ponte-marcha|Ponte com marcha|gluteo|Core|Peso do corpo|gluteo-forca|reps|!|Quadril alto. Tire um pé do chão por vez.
ponte-sapo|Ponte sapo (frog pump)|gluteo||Peso do corpo|gluteo-forca|reps|!|Solas dos pés juntas, joelhos abertos.
ponte-inclinada|Ponte com as costas no sofá|gluteo|Posterior|Peso do corpo|gluteo-forca|reps|2|Costas apoiadas no alto, tronco inclinado. Suba o quadril.
gluteo-polia-joelho|Coice na polia com joelho dobrado|gluteo||Polia|gluteo-iso|br|4|Joelho a 90°. A sola do pé vai para trás.
gluteo-polia-tronco|Coice na polia com tronco inclinado|gluteo|Posterior|Polia|gluteo-iso|br|2|Mãos no aparelho. Perna sobe na linha do tronco.
gluteo-quatro-polia|Coice em quatro apoios na polia|gluteo|Core|Polia|gluteo-iso|br|2|Tornozeleira e colchonete. Barriga firme.
gluteo-quatro-halter|Quatro apoios com halter atrás do joelho|gluteo|Posterior|Halteres|gluteo-iso|kg|!|Halter leve preso na dobra do joelho.
gluteo-elastico-pe|Extensão de quadril em pé com elástico|gluteo|Posterior|Elástico|gluteo-iso|reps||Mãos na parede. Perna vai para trás sem arquear.
extensao-quadril-45|Extensão de quadril no banco 45°|gluteo|Posterior|Banco|gluteo-iso|reps|!|Costas arredondadas e quadril fazendo a força.
abdutora-pausa|Cadeira abdutora com pausa aberta|gluteo||Máquina|abducao|kg||Segure 2 segundos com as pernas abertas.
abdutora-elastico-sentada|Abdução sentada com elástico|gluteo||Elástico|abducao|reps||Elástico acima dos joelhos. Abra e feche devagar.
abdutora-em-pe|Abdução em pé na máquina|gluteo||Máquina|abducao|kg|3|Apoio firme com as mãos. Tronco parado.
abducao-elastico-pe|Abdução em pé com elástico|gluteo||Elástico|abducao|reps||Uma mão no apoio. Perna vai para o lado.
abducao-inclinada-polia|Abdução na polia com o corpo inclinado|gluteo||Polia|abducao|br|2|Segure no aparelho e incline para fora.
caminhada-monstro|Caminhada do monstro com elástico|gluteo|Quadríceps|Elástico|abducao|reps|3|Passos em diagonal para a frente, joelhos abertos.
agachamento-sumo-smith|Agachamento sumô no Smith|gluteo|Quadríceps, adutores|Smith|gluteo-forca|kg|!|Pés afastados e à frente da barra.
agachamento-sumo-elastico|Agachamento sumô com elástico|gluteo|Quadríceps, adutores|Elástico|gluteo-forca|reps|3|Elástico sob os pés. Suba apertando o glúteo.
step-up-gluteo|Subida no banco alto (glúteo)|gluteo|Quadríceps|Halteres|gluteo-forca|kg|!|Tronco inclinado e banco na altura do joelho.
inclinacao-pelvica|Inclinação pélvica na parede|gluteo|Core|Peso do corpo|gluteo-forca|reps||Costas na parede. Encaixe o quadril achatando a lombar e solte.
desenvolvimento-pe-halteres|Desenvolvimento em pé com halteres|ombro|Tríceps, core|Halteres|press|kg|2|Glúteo e barriga firmes. Não arqueie a lombar.
desenvolvimento-neutro|Desenvolvimento com pegada neutra|ombro|Tríceps|Halteres|press|kg||Palmas frente a frente. Costuma aliviar o ombro.
desenvolvimento-alternado|Desenvolvimento alternado, sentado|ombro|Tríceps|Halteres|press|kg||Um braço sobe enquanto o outro espera embaixo.
desenvolvimento-kettlebell|Desenvolvimento com kettlebell|ombro|Tríceps, core|Kettlebell|press|kg|2|Punho reto. O peso descansa no antebraço.
desenvolvimento-kettlebell-invertido|Desenvolvimento com kettlebell invertido|ombro|Antebraço|Kettlebell|press|kg|!|Base para cima. Carga leve e muito controle.
desenvolvimento-maquina-neutra|Desenvolvimento na máquina com pegada neutra|ombro|Tríceps|Máquina|press|kg||Pegadores laterais. Desça até a altura da orelha.
desenvolvimento-maquina-uni|Desenvolvimento na máquina com um braço|ombro|Tríceps, core|Máquina|press|kg||Um lado por vez, costas no encosto.
desenvolvimento-polia|Desenvolvimento na polia, sentado|ombro|Tríceps|Polia|press|br||Banco entre as polias baixas. Tensão constante.
push-press|Push press|ombro|Tríceps, quadríceps|Barra|press|kg|!|Pequeno impulso das pernas e termine com os braços.
desenvolvimento-z|Desenvolvimento sentado no chão|ombro|Core, tríceps|Halteres|press|kg|!|Pernas esticadas, sem encosto. O tronco segura tudo.
desenvolvimento-cubano|Desenvolvimento cubano|ombro|Manguito|Halteres|rotador|kg||Puxe, gire e empurre. Halteres bem leves.
flexao-pike-elevada|Flexão pike com pés no banco|ombro|Tríceps|Peso do corpo|press|reps|!|Pés no banco, quadril alto. Cabeça desce entre as mãos.
parada-parede|Parada de mãos na parede|ombro|Core|Peso do corpo|press|s|!|Barriga firme. Saia com controle antes de cansar demais.
elevacao-lateral-parcial|Elevação lateral parcial|ombro||Halteres|lateral|kg||Só a metade de baixo do movimento, com carga maior.
elevacao-lateral-uni-inclinada|Elevação lateral segurando no apoio|ombro||Halteres|lateral|kg|2|Incline o corpo para fora. Um braço por vez.
elevacao-lateral-pausa|Elevação lateral com pausa em cima|ombro||Halteres|lateral|kg||Segure 2 segundos na linha do ombro.
elevacao-lateral-polia-frente|Elevação lateral na polia pela frente|ombro||Polia|lateral|br||Cabo passa à frente do corpo.
elevacao-lateral-polia-dupla|Elevação lateral nas duas polias|ombro||Polia|lateral|br||Cabos cruzados. Os dois braços sobem juntos.
elevacao-lateral-maquina-uni|Elevação lateral na máquina com um braço|ombro||Máquina|lateral|kg||Empurre com o cotovelo. Um lado por vez.
elevacao-frontal-alternada|Elevação frontal alternada|ombro|Peito|Halteres|lateral|kg||Um braço por vez até a linha dos olhos.
elevacao-frontal-barra|Elevação frontal com barra|ombro|Peito|Barra|lateral|kg||Braços quase retos. Sem balançar o tronco.
elevacao-frontal-elastico|Elevação frontal com elástico|ombro|Peito|Elástico|lateral|reps||Pise no elástico e suba até a altura dos olhos.
elevacao-completa|Elevação lateral até acima da cabeça|ombro|Trapézio|Halteres|lateral|kg||Bem leve. Polegares para cima.
bus-driver|Girar a anilha (motorista)|ombro|Core|Anilha|lateral|kg||Braços à frente. Gire a anilha como um volante.
face-pull-ajoelhado|Face pull ajoelhado|ombro|Costas|Polia|post-ombro|br|3|De joelhos é mais difícil roubar com o corpo.
face-pull-sentado|Face pull sentado|ombro|Costas|Polia|post-ombro|br||Sentado na remada baixa, corda em direção ao rosto.
crucifixo-invertido-uni|Crucifixo invertido na polia com um braço|ombro|Costas|Polia|post-ombro|br||Abra o braço até a linha do ombro.
crucifixo-invertido-sentado|Crucifixo invertido sentado, tronco à frente|ombro|Costas|Halteres|post-ombro|kg|!|Peito perto das coxas. Abra para os lados.
crucifixo-invertido-elastico|Crucifixo invertido com elástico|ombro|Costas|Elástico|post-ombro|reps||Elástico preso à frente. Abra os braços na altura do ombro.
remada-posterior|Remada alta para posterior de ombro|ombro|Costas|Halteres|post-ombro|kg|!|Cotovelos abertos a 90° do tronco.
remada-posterior-polia|Remada na polia com cotovelos altos|ombro|Costas|Polia|post-ombro|br||Sentado, puxe para o alto do peito com cotovelos abertos.
rotacao-externa-polia|Rotação externa na polia|ombro||Polia|rotador|br||Cotovelo colado, com uma toalha entre ele e o corpo.
rotacao-externa-halter|Rotação externa deitado de lado|ombro||Halteres|rotador|kg|3|Cotovelo na cintura. Gire o antebraço para cima.
rotacao-interna|Rotação interna na polia|ombro||Polia|rotador|br||Cotovelo colado. A mão vem em direção à barriga.
rotacao-90|Rotação externa com cotovelo alto|ombro||Polia|rotador|br||Braço na linha do ombro. Gire a mão para cima.
deslizar-parede|Deslizar os braços na parede|ombro|Costas|Peso do corpo|postura|reps||Antebraços na parede. Suba sem encolher os ombros.
passagem-bastao|Passagem de bastão|ombro|Peito|Bastão|postura|reps||Pegada larga. Passe da frente para trás sem forçar.
rosca-direta-polia-barra|Rosca direta na polia com barra|biceps|Antebraço|Polia|rosca|br||Cotovelos fixos. O cabo puxa do começo ao fim.
rosca-simultanea-sentado|Rosca simultânea sentado|biceps|Antebraço|Halteres|rosca|kg||Costas no encosto. Sem impulso.
rosca-alternada-sentado|Rosca alternada sentado|biceps|Antebraço|Halteres|rosca|kg||Um braço por vez, girando a palma para cima.
rosca-martelo-sentado|Rosca martelo sentado|biceps|Antebraço|Halteres|rosca|kg||Palmas frente a frente. Costas no encosto.
rosca-parede|Rosca com as costas na parede|biceps||Barra|rosca|kg||Costas e cotovelos na parede. Impossível roubar.
rosca-drag|Rosca drag|biceps||Barra|rosca|kg|2|A barra sobe raspando no corpo, cotovelos vão para trás.
rosca-aberta|Rosca direta com pegada aberta|biceps||Barra|rosca|kg||Mãos além dos ombros. Ênfase na parte interna.
rosca-fechada|Rosca direta com pegada fechada|biceps||Barra|rosca|kg||Mãos próximas. Ênfase na parte externa.
rosca-scott-maquina|Rosca Scott na máquina|biceps||Máquina|rosca|kg|2|Axilas no apoio. Volte devagar.
rosca-scott-polia|Rosca Scott na polia|biceps||Polia|rosca|br|2|Tensão até no alto do movimento.
rosca-scott-martelo|Rosca Scott martelo|biceps|Antebraço|Halteres|rosca|kg|2|Palma neutra no apoio. Um braço por vez.
rosca-spider-barra|Rosca aranha com barra|biceps||Barra|rosca|kg|!|Peito no banco inclinado. Suba e segure.
rosca-polia-unilateral|Rosca na polia com um braço|biceps||Polia|rosca|br||De frente para a polia baixa. Cotovelo parado.
rosca-polia-deitado|Rosca na polia, deitado|biceps||Polia|rosca|br|!|Deitado no chão, sem balanço possível.
rosca-inclinada-martelo|Rosca martelo no banco inclinado|biceps|Antebraço|Halteres|rosca-along|kg||Braços pendurados para trás. Palma neutra.
rosca-kettlebell|Rosca com kettlebell|biceps|Antebraço|Kettlebell|rosca|kg||O peso puxa para baixo: controle o punho.
rosca-anilha|Rosca com anilha|biceps|Antebraço|Anilha|rosca|kg||Segure pelas laterais. Boa para fechar o treino.
rosca-isometrica|Rosca com um braço parado|biceps||Halteres|rosca|kg||Um braço segura a 90° enquanto o outro repete.
rosca-negativa|Rosca só na descida|biceps||Barra|rosca|kg|!|Suba com ajuda e desça em 5 segundos.
rosca-trx|Rosca na fita suspensa|biceps|Core|Fita|rosca|reps|2|Corpo inclinado para trás. Dobre só os cotovelos.
rosca-martelo-elastico|Rosca martelo com elástico|biceps|Antebraço|Elástico|rosca|reps||Pise no elástico, palmas frente a frente.
rosca-inversa-polia|Rosca inversa na polia|biceps|Antebraço|Polia|rosca|br||Palmas para baixo, punhos retos.
rosca-punho-inversa|Extensão de punho|biceps|Antebraço|Halteres|antebraco|kg||Antebraço apoiado, palma para baixo. Suba o dorso da mão.
rolo-punho|Rolo de punho|biceps|Antebraço|Rolo|antebraco|reps||Enrole a corda até o peso subir. Desça enrolando ao contrário.
pinca-anilha|Pinça de anilha|biceps|Antebraço|Anilha|antebraco|s||Segure a anilha só com a ponta dos dedos.
triceps-corda-pausa|Tríceps corda com pausa embaixo|triceps||Polia|triceps|br||Segure 2 segundos com os braços estendidos.
triceps-barra-v|Tríceps na polia com barra V|triceps||Polia|triceps|br||Pegada confortável para o punho. Cotovelos colados.
triceps-polia-costas|Tríceps na polia de costas|triceps||Polia|triceps|br||De costas para a polia alta. Estique à frente do corpo.
triceps-cruzado|Tríceps cruzado nas duas polias|triceps||Polia|triceps|br||Cada mão pega o cabo do outro lado. Abra para baixo.
triceps-frances-sentado|Tríceps francês sentado com halter|triceps||Halteres|triceps-along|kg||Costas no encosto. As duas mãos no mesmo halter.
triceps-frances-barra|Tríceps francês com barra W|triceps||Barra|triceps-along|kg||Sentado, a barra desce atrás da cabeça.
triceps-frances-polia-uni|Tríceps francês na polia com um braço|triceps||Polia|triceps-along|br||Polia baixa atrás do corpo. Estique para cima.
triceps-frances-elastico|Tríceps francês com elástico|triceps||Elástico|triceps-along|reps||Elástico sob o pé, mãos atrás da cabeça.
triceps-testa-inclinado|Tríceps testa no banco inclinado|triceps||Barra|triceps-along|kg|!|Banco a 30°. A barra passa por trás da cabeça.
triceps-testa-unilateral|Tríceps testa com um halter|triceps||Halteres|triceps-along|kg|!|A outra mão firma o cotovelo.
triceps-tate|Tate press|triceps|Peito|Halteres|triceps|kg|!|Cotovelos abertos. Halteres descem em direção ao peito.
triceps-supino-halteres|Supino fechado com halteres|triceps|Peito|Halteres|triceps|kg|!|Halteres juntos, cotovelos rentes ao corpo.
triceps-supino-smith|Supino fechado no Smith|triceps|Peito|Smith|triceps|kg|!|Mãos na largura dos ombros. Trilho estável.
triceps-paralela-maquina|Paralelas na máquina|triceps|Peito|Máquina|triceps|kg||Sentado, empurre para baixo. Ombros longe das orelhas.
triceps-paralela-assistida|Paralelas no graviton|triceps|Peito|Máquina|triceps|kg|!|A máquina tira parte do peso. Desça até 90°.
triceps-coice-elastico|Tríceps coice com elástico|triceps||Elástico|triceps|reps|2|Braço ao lado do corpo. Estique para trás.
triceps-parede|Tríceps na parede|triceps|Peito|Peso do corpo|triceps|reps||Mãos juntas na parede. Cotovelos dobram para baixo.
triceps-trx|Tríceps na fita suspensa|triceps|Core|Fita|triceps-along|reps|!|Corpo reto. Testa em direção às mãos.
triceps-isometria|Tríceps parado na polia|triceps||Polia|triceps|s||Braços estendidos, aperte e segure.
panturrilha-pausa|Panturrilha em pé com pausa embaixo|panturrilha||Máquina|panturrilha|kg|3|Alongue 3 segundos em cada repetição.
panturrilha-leg-uni|Panturrilha no leg press com uma perna|panturrilha||Máquina|panturrilha|kg|1|Ponta do pé na borda. Joelho quase reto.
panturrilha-hack|Panturrilha no hack|panturrilha||Máquina|panturrilha|kg|!|Costas no apoio. Só o tornozelo se move.
panturrilha-halteres|Panturrilha em pé com halteres|panturrilha||Halteres|panturrilha|kg|2|Halteres ao lado do corpo. Suba o máximo.
panturrilha-sentado-halter|Panturrilha sentado com halter no joelho|panturrilha||Halteres|panturrilha|kg|3|Halter sobre o joelho. Suba e segure.
panturrilha-elastico|Panturrilha com elástico|panturrilha||Elástico|panturrilha|reps||Sentada, elástico na sola. Empurre a ponta do pé.
panturrilha-pontas|Caminhada na ponta dos pés|panturrilha||Peso do corpo|panturrilha|m|!|Passos curtos, calcanhar sempre alto.
panturrilha-pular-corda|Pular corda|panturrilha|Core|Corda|panturrilha|s|!|Saltos baixos, pés juntos, punhos girando.
panturrilha-isometria|Panturrilha parada em cima|panturrilha||Peso do corpo|panturrilha|s||Mãos na parede. Segure na ponta dos pés.
panturrilha-sentada-livre|Elevar os calcanhares sentada|panturrilha||Peso do corpo|panturrilha|reps||Ajuda a circulação das pernas. Suba e desça devagar.
tornozelo-circulos|Círculos com os tornozelos|panturrilha||Peso do corpo|tibial|reps||Sentada, gire para os dois lados. Bom contra inchaço.
tibial-elastico|Tibial com elástico|panturrilha||Elástico|tibial|reps||Puxe a ponta do pé em direção à canela.
tibial-maquina|Tibial na máquina|panturrilha||Máquina|tibial|kg||Suba a ponta dos pés e volte devagar.
prancha-alta|Prancha alta (braços esticados)|core|Ombro|Peso do corpo|prancha|s|!|Mãos embaixo dos ombros, corpo em linha.
prancha-peso|Prancha com anilha nas costas|core||Anilha|prancha|s|!|Só quando passar de 1 minuto sem peso.
prancha-rkc|Prancha curta com força máxima|core|Glúteo|Peso do corpo|prancha|s|!|Aperte tudo por 10 segundos. Curta e intensa.
prancha-sobe-desce|Prancha sobe e desce|core|Tríceps|Peso do corpo|prancha|reps|!|Alterne antebraço e mão sem balançar o quadril.
prancha-perna|Prancha tirando uma perna do chão|core|Glúteo|Peso do corpo|prancha|reps|!|Perna sobe um palmo. Quadril parado.
prancha-lateral-elevacao|Prancha lateral subindo o quadril|core||Peso do corpo|prancha|reps|!|Desça o quadril perto do chão e suba.
prancha-lateral-perna|Prancha lateral com perna elevada|core|Glúteo|Peso do corpo|prancha|s|!|Perna de cima na linha do quadril.
prancha-trx|Prancha na fita suspensa|core||Fita|prancha|s|!|Pés nas fitas. Quadril na linha do corpo.
prancha-bola|Prancha com antebraços na bola|core||Bola|prancha|s|!|Faça pequenos círculos se ficar fácil.
prancha-quatro|Prancha com joelhos fora do chão (urso)|core|Quadríceps|Peso do corpo|estab|s|!|Quatro apoios, joelhos a um palmo do chão.
quatro-apoios-braco|Quatro apoios estendendo um braço|core|Ombro|Peso do corpo|estab|reps|4|Só o braço se estica. Quadril parado.
quatro-apoios-perna|Quatro apoios estendendo uma perna|core|Glúteo|Peso do corpo|estab|reps|4|Só a perna se estica, ponta do pé na altura do quadril.
abraco-bebe|Abraçar a barriga soltando o ar|core||Peso do corpo|estab|reps||Sentada, puxe o ar. Ao soltar, abrace a barriga para dentro devagar.
mobilidade-quadril-bola|Rebolar sentada na bola|core|Quadril|Bola|estab|reps||Círculos e oitos lentos, com um apoio por perto.
postura-crianca|Postura da criança com joelhos abertos|core|Costas|Peso do corpo|estab|s||Joelhos afastados dão espaço à barriga. Respire fundo.
rotacao-toracica|Rotação de tronco em quatro apoios|core|Costas|Peso do corpo|estab|reps|4|Mão atrás da cabeça. Gire o peito para o lado.
pallof-press-ajoelhado|Pallof ajoelhado|core||Polia|anti-rot|br|3|De joelhos o quadril não ajuda. Carga menor.
pallof-elastico|Pallof com elástico|core||Elástico|anti-rot|reps||Elástico preso ao lado. Estique os braços sem girar.
pallof-cima|Pallof levando as mãos ao alto|core|Ombro|Polia|anti-rot|br|2|Estique à frente e depois acima da cabeça.
lenhador-alto|Lenhador de cima para baixo|core||Polia|anti-rot|br|!|Gire o tronco com o quadril acompanhando.
lenhador-baixo|Lenhador de baixo para cima|core|Ombro|Polia|anti-rot|br|!|Da polia baixa até acima do ombro oposto.
landmine-180|Landmine 180|core|Ombro|Barra|anti-rot|kg|!|Barra de um lado ao outro, quadril firme.
flexao-lateral-halter|Flexão lateral com halter|core||Halteres|anti-rot|kg|!|Halter em um lado só. Desça e volte reto.
caminhada-abraco|Caminhada abraçando a carga|core|Costas|Anilha|carregar|kg|!|Anilha ou saco junto ao peito. Passos curtos.
caminhada-kettlebell-rack|Caminhada com kettlebell no ombro|core|Ombro|Kettlebell|carregar|kg|!|Peso no ombro, cotovelo colado.
abdominal-canivete|Abdominal canivete|core||Peso do corpo|abdominal|reps|!|Mãos e pés se encontram no alto.
abdominal-infra-banco|Elevação de pernas no banco|core||Banco|abdominal|reps|!|Segure no banco. Suba enrolando o quadril.
abdominal-reverso|Abdominal reverso|core||Peso do corpo|abdominal|reps|!|Joelhos ao peito, tirando o quadril do chão.
abdominal-paralela|Elevação de pernas nas paralelas|core||Paralelas|abdominal|reps|!|Costas no apoio. Joelhos ou pernas retas.
abdominal-barra-reta|Pés na barra|core|Costas|Barra fixa|abdominal|reps|!|Pendurado, leve os pés até a barra.
abdominal-obliquo|Abdominal oblíquo no chão|core||Peso do corpo|abdominal|reps|!|Cotovelo em direção ao joelho oposto.
abdominal-calcanhar|Tocar os calcanhares|core||Peso do corpo|abdominal|reps|!|Ombros fora do chão. Alcance um calcanhar por vez.
abdominal-tesoura|Tesoura|core||Peso do corpo|abdominal|s|!|Lombar no chão. Pernas alternam perto do chão.
abdominal-bola|Abdominal na bola|core||Bola|abdominal|reps|!|Lombar na bola. Amplitude maior que no chão.
abdominal-polia-pe|Abdominal na polia em pé|core||Polia|abdominal|br|!|De costas para a polia. Enrole o tronco.
abdominal-carga|Abdominal com anilha|core||Anilha|abdominal|kg|!|Anilha no peito. Suba só os ombros.
abdominal-stir|Mexer o caldeirão na bola|core||Bola|abdominal|reps|!|Antebraços na bola. Círculos pequenos.
abdominal-rodinha-joelho|Rolinho com joelhos no chão|core|Costas|Roda|abdominal|reps|!|Vá até onde a lombar não ceder.
vacuo|Vácuo abdominal|core||Peso do corpo|abdominal|s|!|Solte todo o ar e sugue o umbigo.
turco|Levantamento turco|core|Ombro, glúteo|Kettlebell|estab|kg|!|Do chão até ficar em pé com o peso no alto. Aprenda sem carga.
burpee|Burpee|core|Peito, quadríceps|Peso do corpo|abdominal|reps|!|Chão, pés para a frente e salto. Ritmo constante.
bear-crawl|Engatinhar (urso)|core|Ombro|Peso do corpo|estab|m|!|Joelhos perto do chão, passos curtos.
corda-naval|Corda naval|core|Ombro|Corda|abdominal|s|!|Ondas alternadas com os joelhos dobrados.
`;
