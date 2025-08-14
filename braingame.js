
  //custom brain game CA
  //list of all 84 possibilites
  // https://www.pinterest.com/pin/japanese-kanjisymbols-and-meanings--394135404865164067/
  // https://ih1.redbubble.net/image.570038553.5058/flat,750x,075,f-pad,750x1000,f8f8f8.u1.jpg
$( document ).ready(function() {
  console.log( "brain time!" );
  /*
  random music generator
  jake albaugh
  */

  /*
   * data (to be derived from an analyzed piece of music)
   */
  var ChancePkg, Note, Oscillator, Piece, audio_context, bassSequence, draw_sequences, freqs, getSequence, getSequenceHtml, getSequences, getSoundRatio, init, p, performance_interval, piece, playSequences, play_handler, playing, randomVal, stopSequences, trebleSequence;

  /*
   * globals
   */
  // generate a package of chances and values based on an object containing multiple possible zero values
  ChancePkg = function(vals) {
    var amount, i, j, len, new_vals, new_vals_chances, total, val, vals_count, value;
    // generating vals and their chances of occuring
    new_vals = [];
    // get total number of vals
    vals_count = 0;
    for (value in vals) {
      if (vals.hasOwnProperty(value) && vals[value] > 0) {
        vals_count += vals[value];
        new_vals.push([value, vals[value]]);
      }
    }
    // go through new vals and generate chance for each value
    new_vals_chances = [];
    total = 0;
    for (i = j = 0, len = new_vals.length; j < len; i = ++j) {
      val = new_vals[i];
      // relative amount for random selection
      amount = total + ((val[1] / vals_count) * 100000);
      // push amount into chances array
      new_vals_chances.push(amount);

      // set value to be the value, no longer an array of data
      new_vals[i] = parseInt(val[0]);
      // increase base total
      total = amount;
    }
    return {

      // return package which has array for both non-zero vals and their corrosponding chance
      chances: new_vals_chances,
      vals: new_vals
    };
  };

  // get the sound to silence ratio at the smallest scale
  getSoundRatio = function(measures, beats, values) {
    var j, len, new_values, possible, res_value, resolution, usage, value, values_count;
    // generating vals and their chances of occuring
    new_values = [];
    // get total number of vals
    values_count = 0;
    for (value in values) {
      if (values.hasOwnProperty(value) && values[value] > 0) {
        values_count += values[value];
        new_values.push([value, values[value]]);
      }
    }

    // resolution is the smallest sized note
    resolution = beats * (new_values[new_values.length - 1][1] / 4);
    // possible is how many resolution sized notes are in the piece
    possible = measures * (beats * (resolution / 4));
    // usage to be used in the loop
    usage = 0;
    for (j = 0, len = new_values.length; j < len; j++) {
      value = new_values[j];
      // how many resolution values are in a single value? (ie. how many sixteenth notes are in a quarter note)
      res_value = (1 / value[0]) * resolution;
      // use resolution value * occurances
      usage += res_value * value[1];
    }
    return usage / possible;
  };

  // generate clef values based on data
  Piece = function(piece) {
    var bass_clef, beats, composition, measures, treble_clef;
    ({measures, beats, treble_clef, bass_clef, composition} = piece);
    this.treble_clef = {
      // sound ratio is the presence of sound divided by the presenece of silence in the analyzed piece
      sound_ratio: getSoundRatio(measures, beats, treble_clef.values),
      // value package has array for both non-zero values and their corrosponding chance
      values_pkg: new ChancePkg(treble_clef.values),
      // interval package has array for both non-zero intervals and their corrosponding chance
      intervals_pkg: new ChancePkg(treble_clef.intervals),
      // octaves package has array for both non-zero octaves and their corrosponding chance
      octaves_pkg: new ChancePkg(treble_clef.octaves),
      // chords package has array for both non-zero chords and their corrosponding chance
      chords_pkg: new ChancePkg(treble_clef.chords),
      // setting the base octave
      base_octave: 5,
      // tone
      wave: 'sine',
      // gain
      gain: 0.3
    };
    this.bass_clef = {
      // sound ratio is the presence of sound divided by the presenece of silence in the analyzed piece
      sound_ratio: getSoundRatio(measures, beats, bass_clef.values),
      // value package has array for both non-zero values and their corrosponding chance
      values_pkg: new ChancePkg(bass_clef.values),
      // interval package has array for both non-zero intervals and their corrosponding chance
      intervals_pkg: new ChancePkg(bass_clef.intervals),
      // octaves package has array for both non-zero octaves and their corrosponding chance
      octaves_pkg: new ChancePkg(bass_clef.octaves),
      // chords package has array for both non-zero chords and their corrosponding chance
      chords_pkg: new ChancePkg(bass_clef.chords),
      // setting the base octave
      base_octave: 3,
      // tone
      wave: 'sine',
      // gain
      gain: 0.3
    };
    this.composition = composition;
  };

  // initiate audio context
  audio_context = void 0;

  (init = function(g) {
    var e;
    try {
      // "crossbrowser" audio context.
      audio_context = new (g.AudioContext || g.webkitAudioContext)();
    } catch (error) {
      e = error;
      console.log("No web audio oscillator support in this browser");
    }
  })(window);

  // oscillator prototype
  Oscillator = function(tone) {
    var max_gain;
    max_gain = tone.gain;
    this.tone = tone;
    this.play = function() {
      var current_time, gn, o;
      // capturing current time for play start and stop
      current_time = audio_context.currentTime;
      // create oscillator
      o = audio_context.createOscillator();
      // create gain
      gn = audio_context.createGain();

      // set waveform
      o.type = this.tone.wave;
      // set frequency
      if (this.tone.frequency) {
        o.frequency.value = this.tone.frequency;
      }
      // connect oscillator to gain
      o.connect(gn);
      // connect gain to output
      gn.connect(audio_context.destination);
      // set gain amount
      gn.gain.value = (max_gain / this.tone.vol) / 1;
      // play it
      o.start(current_time);
      // stop after sustain
      return o.stop(current_time + this.tone.sustain);
    };
    return this;
  };

  // note frequencies array of octave arrays that start on c (our root note)
  freqs = [[16.351, 17.324, 18.354, 19.445, 20.601, 21.827, 23.124, 24.499, 25.956, 27.5, 29.135, 30.868], [32.703, 34.648, 36.708, 38.891, 41.203, 43.654, 46.249, 48.999, 51.913, 55, 58.27, 61.735], [65.406, 69.296, 73.416, 77.782, 82.407, 87.307, 92.499, 97.999, 103.826, 110, 116.541, 123.471], [130.813, 138.591, 146.832, 155.563, 164.814, 174.614, 184.997, 195.998, 207.652, 220, 233.082, 246.942], [261.626, 277.183, 293.665, 311.127, 329.628, 349.228, 369.994, 391.995, 415.305, 440, 466.164, 493.883], [523.251, 554.365, 587.33, 622.254, 659.255, 698.456, 739.989, 783.991, 830.609, 880, 932.328, 987.767], [1046.502, 1108.731, 1174.659, 1244.508, 1318.51, 1396.913, 1479.978, 1567.982, 1661.219, 1760, 1864.655, 1975.533], [2093.005, 2217.461, 2349.318, 2489.016, 2637.021, 2793.826, 2959.955, 3135.964, 3322.438, 3520, 3729.31, 3951.066], [4186.009, 4434.922, 4698.636, 4978.032, 5274.042, 5587.652, 5919.91, 6271.928, 6644.876, 7040, 7458.62, 7902.132], [8372.018, 8869.844, 9397.272, 9956.064, 10548.084, 11175.304, 11839.82, 12543.856, 13289.752, 14080, 14917.24, 15804.264]];

  // get random val from chance package
  randomVal = function(chance_pkg) {
    var chance, i, j, len, random, ref;
    random = Math.random() * 100000;
    ref = chance_pkg.chances;
    for (i = j = 0, len = ref.length; j < len; i = ++j) {
      chance = ref[i];
      if (random < chance) {
        return chance_pkg.vals[i];
      }
    }
  };

  // get sequence function
  getSequence = function(clef, composition) {
    var blank, chord, duration, interval, j, k, new_chord, new_octave, note, octave, random, ref, ref1, res_value, sequence, value;
    // get the duration in smallest resolution amount
    duration = composition.measures * (composition.beats * (composition.resolution / 4));

    // note sequence
    sequence = [];
    // while there is still duration
    while (duration > 0) {
      // random hit
      random = Math.random();
      // if a hit
      if (random < clef.sound_ratio) {

        // random chord note count
        chord = randomVal(clef.chords_pkg);
        // random length for the chord
        value = randomVal(clef.values_pkg);
        // if there isnt enough space
        if (((1 / value) / (1 / composition.resolution)) >= duration) {
          // make it the length of remaining
          value = (1 / duration) / (1 / composition.resolution);
        }
        // the new chord
        new_chord = {
          length: 1 / value,
          notes: []
        };
// for each note in the chord
        for (note = j = 1, ref = chord; (1 <= ref ? j <= ref : j >= ref); note = 1 <= ref ? ++j : --j) {
          // get a random interval
          interval = randomVal(clef.intervals_pkg);
          // get the random octave
          octave = randomVal(clef.octaves_pkg);
          // make intervale relative to key
          interval += composition.root;
          // if key pushes interval into new octave
          if (interval > 12) {
            interval -= 12;
          }
          // make the octave relative to the clef's octave
          new_octave = clef.base_octave + ((2 - octave) * -1);
          // the frequency of the note
          note = freqs[new_octave - 1][interval];
          // if note doesnt already exist in chord
          if (new_chord.notes.indexOf(note) === -1) {
            // push the frequency into the chord's notes
            new_chord.notes.push({
              freq: note,
              int: interval,
              octave: octave
            });
          } else {
            // duplicate note in chord, ignoring it for now.
            console.log('duplicate note in chord, ignoring it for now.');
          }
        }
        // push the chord into the sequence
        sequence.push(new_chord);
        // get values resolution-relative value
        res_value = Math.floor((1 / value) / (1 / composition.resolution));
        // if we need to add sustain notes
        if (res_value > 1) {
// add blank values
          for (blank = k = 1, ref1 = res_value - 1; (1 <= ref1 ? k <= ref1 : k >= ref1); blank = 1 <= ref1 ? ++k : --k) {
            sequence.push('sus');
          }
        }
        // subtract from the duration
        duration -= res_value;
      } else {
        // it was a miss, add a zero to the sequence
        sequence.push(0);
        // subtract tick from duration
        duration--;
      }
    }
    return sequence;
  };

  Note = function(tone) {
    this.osc = function() {
      return new Oscillator(tone);
    };
  };

  piece = {
    // piece data (auld lang syne)
    measures: 16, // measures in analyzed piece
    beats: 4, // beats per measure in analyzed piece
    // all our analysis will be relative to each clef
    treble_clef: {

      // note values are the duration of the note / chord.
      // this is a map of how many times each value appears in the analyzed data
      values: {
        1: 0, // whole
        1.5: 4, // dotted half
        2: 5, // half
        3: 12, // dotted quarter
        4: 28, // quarter
        6: 0, // dotted eighth
        8: 12, // eighth
        12: 0, // dotted sixteenth
        16: 0, // sixteenth
        32: 0 // thirty-second
      },
      // relative to the key, the intervals are steps between notes and the root (no octaves)
      // this includes all single notes and instances of a note in a chord
      // this is a map of how many times each interval appears in the analyzed data
      intervals: {
        0: 32, // root / perfect unison (F)
        1: 0, // minor second (F#)
        2: 9, // major second (G)
        3: 0, // minor third (G#)
        4: 13, // major third (A)
        5: 0, // perfect fourth (A#)
        6: 6, // tritone (B)
        7: 13, // perfect fifth (C)
        8: 0, // minor sixth (C#)
        9: 15, // major sixth (D)
        10: 0, // minor seventh (D#)
        11: 12 // major seventh (E)
      },
      // octaves are how many times a note appears in each octave (relative to the key)
      octaves: {
        1: 37, // clef - 1
        2: 67, // clef
        3: 1 // clef + 1
      },
      // instead of using proper chords (dyad, triad, 7th, 9th, and 11th), we only analyze how many notes are in the chord
      // this is a map of how many times each chord size appears in the analyzed data
      chords: {
        1: 9, // 1 note
        2: 47, // 2 notes
        3: 0, // 3 notes
        4: 0, // 4 notes
        5: 0 // 5 notes
      }
    },
    bass_clef: {

      // note values are the duration of the note / chord.
      // this is a map of how many times each value appears in the analyzed data
      values: {
        1: 0, // whole
        1.5: 4, // dotted half
        2: 5, // half
        3: 12, // dotted quarter
        4: 28, // quarter
        6: 0, // dotted eighth
        8: 12, // eighth
        12: 0, // dotted sixteenth
        16: 0, // sixteenth
        32: 0 // thirty-second
      },
      // relative to the key, the intervals are steps between notes and the root (no octaves)
      // this includes all single notes and instances of a note in a chord
      // this is a map of how many times each interval appears in the analyzed data
      intervals: {
        0: 25, // root / perfect unison (F)
        1: 0, // minor second (F#)
        2: 1, // major second (G)
        3: 0, // minor third (G#)
        4: 17, // major third (A)
        5: 2, // perfect fourth (A#)
        6: 0, // tritone (B)
        7: 38, // perfect fifth (C)
        8: 1, // minor sixth (C#)
        9: 4, // major sixth (D)
        10: 0, // minor seventh (D#)
        11: 2 // major seventh (E)
      },
      // octaves are how many times a note appears in each octave (relative to the key)
      octaves: {
        1: 2, // clef - 1
        2: 53, // clef
        3: 50 // clef + 1
      },
      // instead of using proper chords (dyad, triad, 7th, 9th, and 11th), we only analyze how many notes are in the chord
      // this is a map of how many times each chord size appears in the analyzed data
      chords: {
        1: 9, // 1 note
        2: 46, // 2 notes
        3: 0, // 3 notes
        4: 0, // 4 notes
        5: 0 // 5 notes
      }
    },
    // defining the desired output composition data
    composition: {
      measures: 32, // bars to generate
      beats: 4, // beats per measure
      tempo: 120, // tempo
      resolution: 16, // resolution scale of piece
      root: 5 // root of key (0-11), 0 is 'C'
    }
  };

  // lets analyze our piece data!
  p = new Piece(piece);

  // sequence stores
  trebleSequence = void 0;

  bassSequence = void 0;

  // get sequences
  getSequences = function() {
    // creating our treble clef
    trebleSequence = getSequence(p.treble_clef, p.composition);
    bassSequence = getSequence(p.bass_clef, p.composition);
    return draw_sequences();
  };

  getSequenceHtml = function(name, composition, sequence) {
    var $seq_html, beats, chord, classname, j, k, left, len, len1, note, notes, out_of_36, ref, width, width_increment;
    $seq_html = $('<div class="' + name + ' clef"></div>');
    beats = composition.measures * (composition.beats * (composition.resolution / 4));
    width_increment = 1 / beats * 100;
    left = 0;
    for (j = 0, len = sequence.length; j < len; j++) {
      chord = sequence[j];
      if (typeof chord === "object") {
        width = width_increment * (chord.length / (1 / composition.resolution));
        width = width_increment;
        classname = 'chord value-' + Math.round((1 / chord.length) * 100) / 100;
        classname = classname.replace('.', '-');
        notes = '';
        ref = chord.notes;
        for (k = 0, len1 = ref.length; k < len1; k++) {
          note = ref[k];
          out_of_36 = 36 - (note.int + ((note.octave - 1) * 12));
          notes += '<span class="note note-' + out_of_36 + '"></span>';
        }
      } else if (chord === 'sus') {
        classname = 'sus';
        width = width_increment;
        notes = '';
      } else {
        width = width_increment;
        classname = 'blank';
        notes = '';
      }
      $seq_html.append('<span class="beat ' + classname + '" style="width: ' + width + '%; left: ' + left + '%">' + notes + '</span>');
      left += width;
    }
    return $seq_html;
  };

  draw_sequences = function() {
    var $staffs, composition;
    composition = p.composition;
    $staffs = $('<div class="staffs-wrapper"></div>');
    $staffs.append(getSequenceHtml('treble', composition, trebleSequence));
    $staffs.append(getSequenceHtml('bass', composition, bassSequence));
    $('#staff').html($staffs);
  };

  performance_interval = void 0;

  // play sequences
  playSequences = function() {
    var beat_width, beats, composition, gains, index, next_beat, sequences, tempo_time, time, waves;
    composition = p.composition;
    sequences = [trebleSequence, bassSequence];
    waves = [p.treble_clef.wave, p.bass_clef.wave];
    gains = [p.treble_clef.gain, p.bass_clef.gain];
    // total beat count
    beats = composition.measures * (composition.beats * (composition.resolution / 4));
    // css width of beat
    beat_width = 100 / beats;
    // relative index
    index = 0;
    // tempo to ms
    tempo_time = 60000 / composition.tempo;

    // single beat instance
    next_beat = function() {
      var beat_count, bps, chord, chord_length_secs, clef, i, j, k, len, len1, n, note, o, ref, sequence, sustain;
      for (i = j = 0, len = sequences.length; j < len; i = ++j) {
        sequence = sequences[i];
        chord = sequence[index];
        // if beat in any rhythm array has value
        if (typeof chord === "object") {
          // beats per second
          bps = composition.tempo / 60;
          // how much of a beat is the length
          beat_count = chord.length / 0.25;
          // sustain of the note in seconds
          chord_length_secs = beat_count * bps / 2;
          sustain = (chord_length_secs / bps) - 0.1;
          ref = chord.notes;
          for (k = 0, len1 = ref.length; k < len1; k++) {
            note = ref[k];
            // new note
            n = new Note({
              frequency: note.freq,
              sustain: sustain,
              wave: waves[i],
              gain: gains[i],
              vol: chord.notes.length
            });
            // new oscillator
            o = n.osc();
            // play oscillator
            o.play();
          }
          if (i === 0) {
            clef = 'treble';
          } else {
            clef = 'bass';
          }
        }
        if (typeof chord === "object") {
          $('.' + clef + ' .beat.active').removeClass('active');
          $('.' + clef + ' .beat.go').removeClass(clef + '-go');
          $('.' + clef + ' .beat:nth-child(' + (index + 1) + ')').addClass(clef + '-go');
        } else if (chord !== 'sus') {
          $('.' + clef + ' .beat.active').removeClass('active');
          $('.' + clef + ' .beat.go').removeClass(clef + '-go');
        }
        $('.beat:nth-child(' + (index + 1) + ')').addClass('active');
      }

      // update index
      return index = (index + 1) % beats;
    };
    // first call of next beat
    next_beat();
    // ms to relative speed (based on resolution)
    time = tempo_time / (composition.resolution / 4);
    // set interval for next beat to occur at approriate time
    return performance_interval = window.setInterval(next_beat, time);
  };

  // stop button
  stopSequences = function() {
    return window.clearInterval(performance_interval);
  };

  // get sequences
  getSequences();

  playing = false;

  play_handler = function(p) {
    if (p === true) {
      playSequences();
    } else {
      stopSequences();
    }
    return playing = p;
  };

  $('#play').click(function() {
    console.log('play')
    $(this).toggleClass('playing');
    $('body').toggleClass('playing');
    $('#new').toggleClass('inactive');
    return play_handler(!playing);
  });

  $('#new').click(function() {
    return getSequences();
  });





/*Brain Game Logic - Cameron Audet - github.com/audetcameron*/
//HELPERS
function randomIntFromInterval(min, max) { // min and max included
  return Math.floor(Math.random() * (max - min + 1) + min)
}
function shuffle(array) {
  let currentIndex = array.length,  randomIndex;
  // While there remain elements to shuffle.
  while (currentIndex != 0) {
    // Pick a remaining element.
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    // And swap it with the current element.
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex], array[currentIndex]];
  }
  return array;
}
//https://stackoverflow.com/questions/19269545/how-to-get-a-number-of-random-elements-from-an-array
function getRandom(arr, n) {
  var result = new Array(n),
  len = arr.length,
  taken = new Array(len);
  if (n > len)
    throw new RangeError("getRandom: more elements taken than available");
  while (n--) {
    var x = Math.floor(Math.random() * len);
    result[n] = arr[x in taken ? taken[x] : x];
    taken[x] = --len in taken ? taken[len] : len;
  }
  return result;
}
//calculate the image placement
//84 total choices on display
let a_total = 84;
//assign the images to a placement
let image_1 = [ 1,26,33,50,58,76]
let image_2 = [ 2,23,37,80]
let image_3 = [ 3,17,59,71]
let image_4 = [ 4,12,24,35,51,57,70,73]
let image_5 = [ 5,15,41,49,77,83]
let image_6 = [ 6,25,31,55,62,74]
let image_7 = [ 7, 21,40,53,66,84]
let image_8 = [ 8,22,39,43,61,79]
let image_9 = [ 9,18,27,36,45,54,63,72,81] //winning
let image_10 = [  10,20,38,47,65]
let image_11 = [  11,19,32,42,48,64,78]
let image_12 = [  13,34,52,56,68]
let image_13 = [  14, 16, 30, 46]
let image_14 = [  28,44,60,69,75]

//TODO, use all icons but shuffle 14 at any time
// let full_list_of_image_files =[] //grab list of all iconfilenames
//var possibilities = getrandom(full_list_of_image_files, 14);
//list of all files, make 14 items
//associate images to array items (need 14 images)
// image file names
var possibilities = [
  'big-great.png',
  'small.png',
  'one.png',
  'two.png',
  'three.png',
  'ten.png',
  'hundred.png',
  'thousand.png',
  'much-many.png',
  'not.png',
  'person.png',
  'man.png',
  'child.png',
  'male.png'
  ];
// console.log(possibilities)

// console.log('possibilities ' + possibilities.length)
// let chosenNuber=randomIntFromInterval(1, possibilities.length);
//  console.log('chosen number ' + chosenNuber)
//  console.log('chosen image ' + possibilities[chosenNuber]);
// let chosenImage = possibilities[chosenNuber];
// console.log(chosenNuber);
// console.log(chosenImage);

shuffle(possibilities);
// console.log(possibilities);


  // //remove the chosen image from the array
  // const arrayWithoutChoice = [];
  // for (let i = 0; i < possibilities.length; i++) {
  //   // console.log(i);
  //   // console.log(possibilities[i]);
  //     if (possibilities[i] !== chosenImage) {
  //         arrayWithoutChoice.push(possibilities[i]);
  //     }
  // }
  // //array without choice will be used to display imaeges that are not 9,18,27,36,45,54,63,72,81
  // console.log(arrayWithoutChoice)

  //get page dimensions
var winWidth = window.innerWidth;
var winHeight = window.innerHeight;

//set varibles
let intro = document.getElementById("intro");
let a_ready = document.getElementById("a_ready");
let a_think = document.getElementById("a_think");
let a_add = document.getElementById("a_add");
let a_subtract = document.getElementById("a_subtract");
let a_got_your_number = document.getElementById("a_got_your_number");
let a_got_it = document.getElementById("a_got_it");
let a_graphic = document.getElementById("a_graphic");
let a_result = document.getElementById("a_result");
let a_thinking = document.getElementById("thinking");
let a_play_again = document.getElementById("play_again");

// Get the display element
const countdownDisplay = document.getElementById('countdown-display');
// Set the initial countdown value
let secondsLeft = 5;

let displayDiv = $('#displayDiv');
let winner = possibilities[8];

//change background colors
var colors = ['#760CE8', '#4782B1', '#E8890C'];
var changeBackground = function() {
  document.body.style.background = colors[Math.floor(Math.random()*colors.length)];
};

function getRandomNumber(min, max) {
  return Math.random() * (max - min) + min;
}

    // a_result.insertAdjacentHTML('beforeend', `<div id="bigWinner" class=" animate__animated "><img src="icons/${winner}" style="" width:80%; height:80%></div>`)


  //clone results
var cloneResults = function(times) {
    // console.log('cloning results')

    //try to pick a random animation TODO
    var animationClasses=["animate__zoomInLeft", "animate__zoomInRight", "animate__bounce"]; //https://animate.style/
    console.log(animationClasses[(Math.floor(Math.random() * animationClasses.length))]);
    // console.log(winner)
    a_result.insertAdjacentHTML('beforeend', `<div id="winner" class="animate__animated"><img src="icons/${winner}"></div>`)
    a_result.insertAdjacentHTML('beforeend', `<div id="bigWinner" class="d-none animate__animated  ${animationClasses[(Math.floor(Math.random() * animationClasses.length))]}"><img src="icons/${winner}" style="" ></div>`)
    // a_result.append(`<div id="winner">${winner}<img src="icons/${winner}" style="" "animate__animated  animate__bounce"></div>`);


    for (var i = 0; i < times; i++) {

      // var clone = a_result.cloneNode(true);
      var winnerNode = document.getElementById("winner");
      var clone = winnerNode.cloneNode(true);
      clone.setAttribute('id', 'cone_' + i);
      clone.style.position = 'absolute';
      clone.style.zIndex = "1";
      clone.classList.add(animationClasses[(Math.floor(Math.random() * animationClasses.length))]);



      // get random numbers for each element
      randomTop = getRandomNumber(0, winHeight);
      randomLeft = getRandomNumber(0, winWidth);

      // update top and left position
      clone.style.top = randomTop +"px";
      clone.style.left = randomLeft +"px";

      a_result.after(clone);

    }//end for loop

  }; //end cloneResults function

  //add click event to ready (ACTION)
  a_ready.addEventListener('click', function () {
    console.log("Lets Begin!");

    $('#play').toggleClass('playing');
    $('body').toggleClass('playing');
    $('#new').toggleClass('inactive');
    $('#staff').toggleClass('d-none');
    $('#triggers').toggleClass('d-none');
    play_handler(!playing);

    setTimeout(() => {
      intro.style.display = "none";
      a_think.classList.remove('d-none');
    }, 0.5 * 1000); // executes after .5 seconds

    setTimeout(() => {
      a_add.classList.remove('d-none');
    }, 4.5 * 1000); // executes after 4.5 seconds

    setTimeout(() => {
      a_subtract.classList.remove('d-none');
    }, 8.5 * 1000); // executes after 8.5 seconds

    setTimeout(() => {
      a_got_your_number.classList.remove('d-none');
    }, 12.5 * 1000); // executes after 12.5 seconds
  });



  function buildDisplayDivs(){
    for (let z = 0; z < a_total; z++) {
      // console.log(z + ' is in 1? ' + image_1.indexOf(z));

      if(image_1.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[0]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);
      // console.log('show image 1' + possibilities[0])

      }else if(image_2.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[1]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);

      // console.log('show image 2' + possibilities[1] )

      }else if(image_3.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[2]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);

      // console.log('show image 3'+ possibilities[2])

      }else if(image_4.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[3]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);

      // console.log('show image 4'+ possibilities[3])

      }else if(image_5.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[4]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);
      // console.log('show image 5'+ possibilities[4])
      }else if(image_6.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[5]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);
      // console.log('show image 6'+ possibilities[5])
      }else if(image_7.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[6]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);
      // console.log('show image 7'+ possibilities[6])
      }else if(image_8.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[7]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);
      // console.log('show image 8'+ possibilities[7])
      }else if(image_9.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[8]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);
      // console.log('show image 9 winner'+ possibilities[8])
      }else if(image_10.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[9]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);
      // console.log('show image 10'+ possibilities[9])
      }else if(image_11.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[10]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);
      // console.log('show image 11'+ possibilities[10])
      }else if(image_12.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[11]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);
      // console.log('show image 12'+ possibilities[11])
      }else if(image_13.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[12]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);
      // console.log('show image 13'+ possibilities[12])
      }else if(image_14.indexOf(z) != '-1'){
        displayDiv.append(`
          <div style="margin:10px; height:90px; width:58px;position:relative;">
          <img src="icons/${possibilities[13]}" style="" "animate__animated  animate__bounce">
          <span style="color:red;position:absolute;bottom:0; left:50%;right:50%">${z}</span>
          </div>
          `);
      // console.log('show image 14'+ possibilities[13])
      }else{
      // console.log('not')
      }
    }
    return;
  }

  //after they have their number confirmation click (ACTION)
  a_got_it.addEventListener('click', function () {
    if(dev){
      console.log('dev mode click confirmation')
    }
    setTimeout(() => {
      a_think.classList.add('d-none');
      a_add.classList.add('d-none');
      a_subtract.classList.add('d-none');
      a_got_your_number.classList.add('d-none');


// Update the display immediately
countdownDisplay.textContent = secondsLeft;

// Set up the interval to update the countdown
const countdownInterval = setInterval(() => {
    secondsLeft--; // Decrement the seconds

    if (secondsLeft >= 0) {
        countdownDisplay.textContent = secondsLeft; // Update the display
    } else {
        clearInterval(countdownInterval); // Stop the interval when countdown finishes
        countdownDisplay.textContent = "Time's Up!"; // Display a final message
    }
}, 1000); // Update every 1000 milliseconds (1 second)


      //HERE IS WHERE WE BUILD THE DISPLAY DIVS

      //show graphic
      a_graphic.classList.remove('d-none');
    }, 0.5 * 1000); // executes after 2.5 seconds

    //build the cards
    buildDisplayDivs();
    //stop next steps
    if(dev){
      console.log('dev mode click confirmation')
      return; //kill the return when done
    }

    //let them find their number then hide the grahpic
    setTimeout(() => {
      a_graphic.classList.add('d-none');
    }, 8.5 * 1000); // executes after 5.5 seconds


    //flash body bg
    setTimeout(() => {
      changeBackground();
      //show thinking div
       a_thinking.classList.remove('d-none');
    }, 8.55 * 1000); // flash after 5.55 seconds
    setTimeout(() => {
      changeBackground();
    }, 9.5 * 1000); // flash after 5.6 seconds
    setTimeout(() => {
      changeBackground();
    }, 10.5 * 1000); // flash after 5.65 seconds
    setTimeout(() => {
      changeBackground();
    }, 11.5 * 1000); // flash after 5.65 seconds
    setTimeout(() => {
      changeBackground();
    }, 12.5 * 1000); // flash after 5.65 seconds
    setTimeout(() => {
      changeBackground();
    }, 13.5 * 1000); // flash after 5.65 seconds
    setTimeout(() => {
     document.body.style.background='black';
    }, 14.5 * 1000); // flash after 5.65 seconds
    setTimeout(() => {
      //show result
      a_result.classList.remove('d-none');
      a_thinking.classList.add('d-none');
      //clone them all/show the result
      cloneResults(100)//make 1000

      //make a big one
      $('#bigWinner').fadeIn();

      //show special thanks

      //stop the music
      // $('#play').toggleClass('playing');
      // $('body').toggleClass('playing');
      // $('#new').toggleClass('inactive');
      $('#play').removeClass('playing');
      $('body').removeClass('playing');
      // $('#new').toggleClass('inactive');
      // play_handler(!playing);
      play_handler(false);

    }, 14.55 * 1000); // flash after 14.55 seconds


  });





play_again.addEventListener('click', function () {
window.location.reload(true);
});
//for testing
  window.addEventListener('load', function(event) {
  // console.log('loaded')
  // a_result.classList.remove('d-none');

  // cloneResults(100)
  });

//fordev
  let dev_a_got_it = document.getElementById("dev_a_got_it");
  let dev = false;
  dev_a_got_it.addEventListener('click', function () {
    dev = true;
    console.log('clicked')
    a_got_it.click(true)
  });


});

// }).call(this);


