// Кто встаёт в чужую клетку, и к кому встают: «The swarm can occupy another creature's space and vice versa». SRD 5.1, с. 389–391.
// Досягаемость у большинства роёв 0 футов: иначе им некого укусить. Отдельно от записей существ: те большие, экрану их не загружают.
const swarms = new Set(['swarm-of-bats', 'swarm-of-insects', 'swarm-of-poisonous-snakes', 'swarm-of-quippers', 'swarm-of-rats', 'swarm-of-ravens']);
export const sharesSpace = (creature: string | undefined): boolean => creature !== undefined && swarms.has(creature);
