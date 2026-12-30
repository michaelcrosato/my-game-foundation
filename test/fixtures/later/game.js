// The late game without its rehearsal: what the show makes only when it's needed is then built in the middle of play, and the check has to say so.
import late from '../late/game.js';
export default { ...late, id: 'later', title: 'Later', rehearse: false };
