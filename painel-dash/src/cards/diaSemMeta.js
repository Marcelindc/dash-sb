// Dia sem meta do dia: sábado, domingo ou feriado (25/12). Quem decide é o servidor (dia_util e feriado,
// FERIADOS_SEM_VENDA no main.py); aqui fica só o nome que aparece nos cards e nas janelas.
export const nomeDiaSemMeta = (feriado) => (feriado ? 'Feriado' : 'Fim de semana');
