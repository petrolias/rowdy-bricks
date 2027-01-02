/* Speedy on the screen: what it says of itself and its little scene. */
(function () {
  'use strict';
  var Looks = globalThis.RowdyLooks;

  Looks.add('mode', 'solo', {
    rule: 'Faster and faster.',
    shortRule: 'Faster and faster.',
    picture: function (H) {
      var doll = H.doll, moving = H.moving, brick = H.brick, id = H.brickIds, INK = Looks.pen.INK;
      var glass = '<path d="M74 14H122M74 82H122" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M80 17C80 36 94 42 94 48C94 54 80 60 80 79H116C116 60 102 54 102 48C102 42 116 36 116 17Z" fill="#FFF6DE" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M86 30H110C108 37 101 41 98 46C95 41 88 37 86 30ZM83 77C86 66 92 62 98 62C104 62 110 66 113 77Z" fill="#F2882E"/>';
      return H.street('#BCA9EA', '#A68FDD') + glass + moving('drop', brick(id[2], 128, 22, 9)) + brick(id[0], 126, 79, 8, true) + doll(0, 12, 34, 58, 'happy');
    },
    // the switch of the card it shares: an hourglass
    sign: function () {
      var INK = Looks.pen.INK;
      return '<svg viewBox="0 0 48 48"><path d="M13 7C13 17 20 20 20 24C20 28 13 31 13 41H35C35 31 28 28 28 24C28 20 35 17 35 7Z" fill="#FFF6DE" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M18 14H30C28 18 26 19 24 22C22 19 20 18 18 14ZM16 39C17 33 20 31 24 31C28 31 31 33 32 39Z" fill="#F2882E"/>' +
        '<path d="M8 6H40M8 42H40" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/></svg>';
    },
    // where a device from before the lists of five kept its scores
    oldScores: { list: 'rowdy.scores' }
  });
})();
