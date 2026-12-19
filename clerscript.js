const textElement = document.getElementById("c_game-text");
const optionButtonsElement = document.getElementById("c_game-option-buttons");


//I stole this from Dmitrii in France, many thanks for his works.
//Original project can be found at: https://github.com/Dimterion/Interactive-text-adventure-game
//Of course, I only copied the code: the text is all mine
//The world in this story is loosely based on The Dispossessed by Ursula K. Le Guin. I recommend you read it. She puts it down a lot better than how I did it here.

let state = {};

function startGame() {
  state = {};
  showTextNode(1);
}

function showTextNode(textNodeIndex) {
  const textNode = textNodes.find((textNode) => textNode.id === textNodeIndex);
  textElement.innerHTML = textNode.text;
  while (optionButtonsElement.firstChild) {
    optionButtonsElement.removeChild(optionButtonsElement.firstChild);
  }

  textNode.options.forEach((option) => {
    if (showOption(option)) {
      const button = document.createElement("button");
      button.innerText = option.text;
      button.classList.add("k-butt");
      button.addEventListener("click", () => selectOption(option));
      optionButtonsElement.appendChild(button);
    }
  });
}

function showOption(option) {
  return option.requiredState == null || option.requiredState(state);
}

function selectOption(option) {
  const nextTextNodeId = option.nextText;
  if (nextTextNodeId <= 0) {
    return startGame();
  }
  state = Object.assign(state, option.setState);
  showTextNode(nextTextNodeId);
}

const textNodes = [
  {
    id: 1,
    text: `
&nbsp;___________&nbsp;&nbsp;______&nbsp;&nbsp;&nbsp;&nbsp;_______&nbsp;&nbsp;&nbsp;__&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;__&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<br>
("&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;_&nbsp;&nbsp;&nbsp;")/&nbsp;&nbsp;&nbsp;&nbsp;"&nbsp;\\&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;__&nbsp;"\\&nbsp;|"&nbsp;\\&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/""\\&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<br>
&nbsp;)__/&nbsp;&nbsp;\\\\__///&nbsp;____&nbsp;&nbsp;\\&nbsp;(.&nbsp;|__)&nbsp;:)||&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;\\&nbsp;&nbsp;&nbsp;&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;\\\\_&nbsp;/&nbsp;&nbsp;/&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;)&nbsp;:)|:&nbsp;&nbsp;____/&nbsp;|:&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/'&nbsp;/\\&nbsp;&nbsp;\\&nbsp;&nbsp;&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;|.&nbsp;&nbsp;|&nbsp;(:&nbsp;(____/&nbsp;//&nbsp;(|&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;|.&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;//&nbsp;&nbsp;__'&nbsp;&nbsp;\\&nbsp;&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;\\:&nbsp;&nbsp;|&nbsp;&nbsp;\\&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;/|__/&nbsp;\\&nbsp;&nbsp;&nbsp;&nbsp;/\\&nbsp;&nbsp;|\\&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;\\\\&nbsp;&nbsp;\\&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\\__|&nbsp;&nbsp;&nbsp;\\"_____/&nbsp;(_______)&nbsp;&nbsp;(__\\_|_)(___/&nbsp;&nbsp;&nbsp;&nbsp;\\___)<br>


Made by: C.L.A.
<br><br>
Welcome back, <b>Mori</b>.`,
    options: [
      {
        text: `New game`,
        nextText: 6,
      },
      {
        text: `Continue game`,
        nextText: 2,
      },
    ],
  },
  {
    id: 2,
    text: `Last session you only entered your name, remember? There is no save for you to continue.`,
    options: [
      {
        text: `Return to menu.`,
        nextText: 3,
      },
    ],
  },
  {
    id: 3,
    text: `<p style="font-family:'Lucida Console', monospace">
&nbsp;___________&nbsp;&nbsp;______&nbsp;&nbsp;&nbsp;&nbsp;_______&nbsp;&nbsp;&nbsp;__&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;__&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<br>
("&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;_&nbsp;&nbsp;&nbsp;")/&nbsp;&nbsp;&nbsp;&nbsp;"&nbsp;\\&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;__&nbsp;"\\&nbsp;|"&nbsp;\\&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/""\\&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<br>
&nbsp;)__/&nbsp;&nbsp;\\\\__///&nbsp;____&nbsp;&nbsp;\\&nbsp;(.&nbsp;|__)&nbsp;:)||&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;\\&nbsp;&nbsp;&nbsp;&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;\\\\_&nbsp;/&nbsp;&nbsp;/&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;)&nbsp;:)|:&nbsp;&nbsp;____/&nbsp;|:&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/'&nbsp;/\\&nbsp;&nbsp;\\&nbsp;&nbsp;&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;|.&nbsp;&nbsp;|&nbsp;(:&nbsp;(____/&nbsp;//&nbsp;(|&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;|.&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;//&nbsp;&nbsp;__'&nbsp;&nbsp;\\&nbsp;&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;\\:&nbsp;&nbsp;|&nbsp;&nbsp;\\&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;/|__/&nbsp;\\&nbsp;&nbsp;&nbsp;&nbsp;/\\&nbsp;&nbsp;|\\&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;\\\\&nbsp;&nbsp;\\&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\\__|&nbsp;&nbsp;&nbsp;\\"_____/&nbsp;(_______)&nbsp;&nbsp;(__\\_|_)(___/&nbsp;&nbsp;&nbsp;&nbsp;\\___)<br>
</p>

Made by: C.L.A.
<br><br>
Welcome back, <b>Mori</b>.`,
    options: [
      {
        text: `New game`,
        nextText: 6,
      },
      {
        text: `Continue game`,
        nextText: 4,
      },
    ],
  },
  {
    id: 4,
    text: `Have you forgotten how to read?`,
    options: [
      {
        text: `I'm sorry.`,
        nextText: 5,
      },
    ],
  },
  {
    id: 5,
    text: `<p style="font-family:'Lucida Console', monospace">
&nbsp;___________&nbsp;&nbsp;______&nbsp;&nbsp;&nbsp;&nbsp;_______&nbsp;&nbsp;&nbsp;__&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;__&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<br>
("&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;_&nbsp;&nbsp;&nbsp;")/&nbsp;&nbsp;&nbsp;&nbsp;"&nbsp;\\&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;__&nbsp;"\\&nbsp;|"&nbsp;\\&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/""\\&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<br>
&nbsp;)__/&nbsp;&nbsp;\\\\__///&nbsp;____&nbsp;&nbsp;\\&nbsp;(.&nbsp;|__)&nbsp;:)||&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;\\&nbsp;&nbsp;&nbsp;&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;\\\\_&nbsp;/&nbsp;&nbsp;/&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;)&nbsp;:)|:&nbsp;&nbsp;____/&nbsp;|:&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/'&nbsp;/\\&nbsp;&nbsp;\\&nbsp;&nbsp;&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;|.&nbsp;&nbsp;|&nbsp;(:&nbsp;(____/&nbsp;//&nbsp;(|&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;|.&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;//&nbsp;&nbsp;__'&nbsp;&nbsp;\\&nbsp;&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;\\:&nbsp;&nbsp;|&nbsp;&nbsp;\\&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;/|__/&nbsp;\\&nbsp;&nbsp;&nbsp;&nbsp;/\\&nbsp;&nbsp;|\\&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;\\\\&nbsp;&nbsp;\\&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\\__|&nbsp;&nbsp;&nbsp;\\"_____/&nbsp;(_______)&nbsp;&nbsp;(__\\_|_)(___/&nbsp;&nbsp;&nbsp;&nbsp;\\___)<br>
</p>

Made by: C.L.A.
<br><br>
Welcome back, <b>Mori</b>.`,
    options: [
      {
        text: `New game`,
        nextText: 6,
      },
    ],
  },
  {
    id: 6,
    text: `It is your birthday today — your fifteenth. Even though that is not of much importance, you want to celebrate it a bit and head to a lending library.
    <br>
    When you enter the room, there are about fifteen other people browsing the shelves.
    Some are looking for a fun activity, maybe a board game, while others are looking for some tools they need to repair their leaky roof.
    <br><br>
    You take your time to look around at what things there are available, and your eye lands on three interesting things.
    <br><br>
    ) A  book on crops.&nbsp;&nbsp;<br>
    ) A cyberdeck.&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<br>
    ) An electric drill.<br>`,
    options: [
      {
        text: `You take the book.`,
        nextText: 7,
      },
      {
        text: `You take the cyberdeck.`,
        nextText: 8,
      },
      {
        text: `You take the drill.`,
        nextText: 7,
      },
    ],
  },
  {
    id: 7,
    text: `You walk towards your chosen object, but just before putting your hand on it you have a change of mind.<br>
    Deep down, you know that the cyberdeck is the option that you will get the most out of.`,
    options: [
      {
        text: `You take the cyberdeck instead.`,
        nextText: 8,
      },
    ],
  },
  {
    id: 8,
    text: `You decide to get some new clothes as well. Loose white robes of bleached linen, with a scarlet band running from right shoulder to right ankle. You combine them with a simple bleached linen cap, culminating in two peaks, one above each ear.
    <br> It is simple but refined, and you think it'll suite you for this year.
    <br> After getting changed you decide to examine your cyberdeck up close.
    It has obviously passed through many other hands.
    There are some scratches on the case, and the corners are rounded from repeated usage, but it is still intact and in working order.
    You hope that soon you will have the skills to build one of your own, but that until that time it gives you a lot of valuable insights and knowledge.`,
    options: [
      {
        text: `Return home.`,
        nextText: 9,
      },
      {
        text: `Go to the communal space.`,
        nextText: 21,
      },
    ],
  },
  {
    id: 9,
    text: `You leave the building and are lashed in the face by cold wind. Quickly, you dive inside the bus shelter and take cover behind its walls. Three minutes later, your bus appears around the corner. It's a modernized battery-electric PAZ-3205, known as the PAZ-3205E. Its humming of magnets and clicking of relays greets you as you get in, and you greet the driver in return.
    <br><br>
    You take a window seat at the rear. The bus drives out of the city and into the grassy plains.`,
    options: [
      {
        text: `Put on some music and stare out the window.`,
        nextText: 17,
      },
      {
        text: `Try out your cyberdeck.`,
        nextText: 10,
      },
    ],
  },
  {
    id: 10,
    text: `You pull out the connector cable from your cyberdeck and plug it into the socket besides your seat. The screen wakes up, and after loading for a few seconds you are presented with two different options for the connected vehicle.`,
    options: [
      {
        text: `Look at the diagnostics.`,
        nextText: 11,
      },
      {
        text: `Check out the seat settings.`,
        nextText: 16,
      },
    ],
  },
  {
    id: 11,
    text: `On the black background of your screen various numbers, graphs, and gauges suddenly spring to life. You see the constantly updating figures dance before your eyes, and get lost in analysing them. Before you know it, you hear your stop announced over the intercom.`,
    options: [
      {
        text: `Get off the bus.`,
        nextText: 12,
      },
      {
        text: `Stay seated.`,
        nextText: 20,
      },
    ],
  },
  {
    id: 12,
    text: `In front of you stands the building you live. It towers six floors above the surrounding landscape, and warm light floods from the windows. After taking it in for a minute, you push open the door and enter the lobby.
    <br><br>
    It is quiet in here, but it's late already. The children will have gone to bed, and the adults that live in your building mostly engage in noiseless hobbies and activities.
    Most of the people that live here you like.
    They know what you want and what you want not, and they are kind in their actions and words.
    Sometimes you even feel understood, but regardlessly, you can always tell that they put in an effort.
    <br><br>
    In front of you is the stairwell, on your right is the door to the communal space that takes up most of the ground floor. You can see some people sitting inside.`,
    options: [
      {
        text: `Go up to your room.`,
        nextText: 13,
      },
      {
        text: `Enter the communal space.`,
        nextText: 19,
      },
    ],
  },
  {
    id: 13,
    text: `You ascend the stairs and enter your room on the third floor. It's small, but big enough to contain all of your tech.
    Unlike most people, who share a dorm with others, you have a private room.
    While this is usually reserved for couples, the other people in your building did not mind you taking one, considering your out of kilter sleeping schedule.`,
    options: [
      {
        text: `Go to bed.`,
        nextText: 14,
      },
      {
        text: `Boot up your computer.`,
        nextText: 15,
      },
    ],
  },
  {
    id: 14,
    text: `You decide that all of the happenings of the day have been more than enough. Your body feels heavy and tired, and although your mind is still racing with all of the new possibilities this cyberdeck gives you, you know that once you tuck yourself in under your sheets you will soon find mental calm.
    <br><br>
    You walk to the bathroom to brush your teeth, during which you run into one of the people from the dorm next to you. You exchange friendly greetings and they tell you that tomorrow, they want to hear everything about what you did today. You promise to do so.
    <br><br>
    You return to your room and change into a pyjama. You get into your bed, and turn off your bedside lamp. You put your head down on the pillow. You hear the humming of your server. You drift off into a dream of light.
    <br><br>
    THE END (half ending)`,    
    options: [
      {
        text: `Restart`,
        nextText: 6,
      },
      {
        text: `Exit`,
        nextText: 1,
      },
    ],
  },
  {
    id: 15,
    text: `You press a single button and your whole rooms lights up like a christmas tree.
    What was merely a quiet hum before swells into an orchestra of fans and drives, clamoring like the birds of the forest trying to attract a mate.
    One by one the screens light up as well. As if on cue, the second the fans start winding down again your music-system boots.
    A song you've never heard before starts playing, "Spring Is Coming With A Strawberry In The Mouth" by Caroline Polachek.
    Despite the novelty, its rhythm comes to define the pace of the rest of your evening.
    You plug your cyberdeck in and get to work, performing a complete digital autopsy of its systems, subsystems, boards, connectors, and specs.
    It takes hours, but the work fills you with a deep gratification.

    <br><br><br><br>

    Despite the fact that life has been shit sometimes, despite the fact that you know you are different from most people in ways that they can never even come close to understanding,
    despite the fact that even those people that are close to you and that you hold so dear still seem to not know who you are at all, despite all of these things that suck and that have sucked and that always will be something that suck,
    you know that there is so much beauty out there. You know that there is beauty in trying, in people paying attention and looking after you, after themselves, after the world.
    That there is beauty in nature and in what is built, in effort and in laying back, in talking and in silence, in tears of joy and tears of sadness, in letting go and in holding on.
    <br><br>
    Keep your eyes open for what is beautiful and what is kind, <b>Mori</b>. For in the end, all is Grace.
    <br><br>
    After this revelation it became clear to you that many more years of pain and joy await you still. <br>
    You go to bed and fall into a deep slumber.
    <br><br>
    THE END (full ending)`,
    options: [
      {
        text: `Restart`,
        nextText: 6,
      },
      {
        text: `Exit`,
        nextText: 1,
      },
    ],
  },
  {
    id: 16,
    text: `You never realised that these buses were so interactive.
    You can adjust the aircon, the seat heating, the inclination of the back-rest, the overhead lights; there even is an option for the built in radio.
    You fiddle around with the options a bit and end up seated like a royal in a private jet.
    Your butt nice and warm, and some local radio station sounds from the tinny speakers.
    Not long after, your apartment building comes into view.`,
    options: [
      {
        text: `Get off the bus.`,
        nextText: 12,
      },
    ],
  },
  {
    id: 17,
    text: `You plug your IEMs into the cyberdeck and hit shuffle. The first song that comes on is "A Day in the Life" by the Beatles.
    It's a shame about that guy in the car, because the light really has changed. A few years back you could have never imagined anything like this.
    Yet now you are living it, now life really is better. They say that good things come to those who wait, but it's more complicated than that.
    Sure, things take time to set in motion, but nothing would have happened if you never put it into motion in the first place.
    Looking back, you are glad that you did.
    <br><br>
    A few songs later, you see your apartment building come into view.`,
    options: [
      {
        text: `Get off the bus.`,
        nextText: 12,
      },
      {
        text: `Stay seated.`,
        nextText: 18,
      },
    ],
  },
  {
    id: 18,
    text: `Your seat is so nice and warm that you cannot conceive getting up. You decide to ride the bus out to the end of the line.
    <br><br>
    About half an hour later it comes to a stop at the final station. By now, the sun has set and the wind has picked up even more.
    You ask the driver if this bus will return along the same line.
    They tell you that it will, and that you can stay seated if you like.
    No further questions are asked, and you turn your music back on. Outside your window, you see the shimmering lights of apartment blocks spread out among the woods.<br>
    You wonder if they put this terminus up on a hill for precisely this reason; to look back at what came before, and what will be again in the future.
    The bus sets into motion again, and a few turns later you're back in the woods.<br>
    Gone, by The Sundays.<br>
    Kyoto, by Phoebe Bridgers.<br>
    Thoroughfare, by Ethel Cain.<br>
    And finally, Whiteout, by Warpaint. During the droning out of the last chord of this song your apartment comes into view again. You press the stop button.
    `,
    options: [
      {
        text: `Get off the bus.`,
        nextText: 12,
      },
    ],
  },
  {
    id: 19,
    text: `About twenty people are here, spread across various tables. You walk up to a group that you know quite well. They are playing a card game.
    <br><br>
    "Hi Mori!", one says, "How was your birthday?"<br>
    You explain that you are tired and that you will tell them everything tomorrow. You ask what card game they are playing.<br>
    "It's a game called toepen, I learned it when I was a kid and never stopped playing it. It's quite simple, next time that you are around I will explain the rules to you."<br>
    You look at their hand: 10&spades;, 9&spades;, 9&diams;, 9&clubs;.<br>
    Even though you never have played the game, you know that they will win this round.
    <br><br>
    You say goodbye and wave at the other people in the room who by now have become aware of your presence. You exit the communal room and head up the stairs.`,
    options: [
      {
        text: `Go to your room.`,
        nextText: 13,
      },
    ],
  },
  {
    id: 20,
    text: `You are so engrossed in learning the ins and outs of the cyberdeck that you decide to ride the bus out to the end of the line.
    <br><br>
    About half an hour later it comes to a stop at the final station. By now, the sun has set and the wind has picked up even more.
    You ask the driver if this bus will return along the same line.
    They tell you that it will, and that you can stay seated if you like.
    No further questions are asked, and you plug your IEMs into your cyberdeck. Outside of your window, you see the shimmering lights of apartment blocks spread out among the woods.<br>
    You wonder if they put this terminus up on a hill for precisely this reason; to look back at what came before, and what will be again in the future.
    The bus sets into motion again, and a few turns later you're back in the woods.<br>
    Gone, by The Sundays.<br>
    Kyoto, by Phoebe Bridgers.<br>
    Thoroughfare, by Ethel Cain.<br>
    And finally, Whiteout, by Warpaint. During the droning out of the last chord of this song your apartment comes into view again. You press the stop button.`,
    options: [
      {
        text: `Get off the bus.`,
        nextText: 12,
      },
    ],
  },
  {
    id: 21,
    text: `You enter the room and see a group of other birthday kids standing on your left, and a group of adults seated at a table on your right.`,
    options: [
      {
        text: `Go towards the kids.`,
        nextText: 22,
      },
      {
        text: `Go towards the adults`,
        nextText: 23,
      },
    ],
  },
  {
    id: 22,
    text: `The other kids are talking with each other about their future plans.
    Most of them seem content with a life of bouncing around from thing to thing, doing agricultural work, or construction, or helping out in one of the many small workshops.<br>
    Others seem pretty dead set on a specific skill already. They want to become master woodworkers, or experts in the arts of biology. One of them can think of no other future than being a locomotive engineer.
    <br><br>
    They ask you what you want to do later, and you say that you do not know. Preferrably something with computers, though. Maybe editing a movie.<br>
    The other kids crow with content. It seems like your answer pleased them.`,
    options: [
      {
        text: `Go towards the adults.`,
        nextText: 24,
      },
      {
        text: `Leave.`,
        nextText: 9,
      },
    ],
  },
  {
    id: 23,
    text: `Four adults are sitting at a table. Upon closer inspection, they are all asleep.
    <br><br>
    One of the kids splits of from the group and comes towards you.<br>
    "They are night shifters", they say to you, "there was a leak in a water main last night and they had it patched up within an hour."<br>
    Impressed by their skill and dedication, you leave them to rest.`,
    options: [
      {
        text: `Go towards the kids.`,
        nextText: 25,
      },
      {
        text: `Leave.`,
        nextText: 9,
      },
    ],
  },
  {
    id: 24,
    text: `Four adults are sitting at a table. Upon closer inspection, they are all asleep.
    <br><br>
    One of the kids splits of from the group and comes towards you.<br>
    "They are night shifters", they say to you, "there was a leak in a water main last night and they had it patched up within an hour."<br>
    Impressed by their skill and dedication, you leave them to rest.`,
    options: [
      {
        text: `Leave.`,
        nextText: 9,
      },

    ],
  },
  {
    id: 25,
    text: `The other kids are talking with each other about their future plans.
    Most of them seem content with a life of bouncing around from thing to thing, sometimes doing agricultural work, or construction, or helping out in one of the many small shops.<br>
    Others seem pretty dead set already on a specific skill. They want to become master woodworkers, or experts in the arts of biology. One of them can think of no other future than being a locomotive engineer.
    <br><br>
    They ask you what you want to do later, and you say that you do not know. Preferrably something with computers, tho. Maybe editing a movie.<br>
    The other kids crow with content. It seems like your answer pleased them.`,
    options: [
      {
        text: `Leave.`,
        nextText: 9,
      },
    ],
  },
];

startGame();
