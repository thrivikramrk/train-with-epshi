# Train With Epshi

[Visit the site](https://thrivikramrk.github.io/train-with-epshi/)

Personal training with Epshiba and Elite Kinetics in Coimbatore and online. GitHub Pages serves the root of main with no build step.

## Local preview

Run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory and open [the preview](http://127.0.0.1:8000/).

## Layout and motion

The page scrolls vertically through the introduction, coach, training options and contact details. The middle sections briefly share a sticky viewport. The weight plate in plate.js is drawn as a projected cylinder with separate textures for its face and centre insert. Its centre opening has a radius of 14% of the plate radius. The zoom and photo reveal are coordinated in site.js.

Play story follows the same vertical path. Use the pause control or scroll to take over. Reduced motion displays the same sections in normal document flow with a stationary plate. Touch scrolling stays native.

## Content and assets

The contact numbers and five training options are in index.html. Selecting a setting prepares an enquiry for the Elite Kinetics WhatsApp link. Visitors decide whether to send it. The site has no submission backend.

The opening portrait and social preview are AI-assisted adaptations of the supplied Elite Kinetics poster. Additional photography comes from Unsplash under the [Unsplash License](https://unsplash.com/license). The [barbell lift](https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5) and [training partners](https://images.unsplash.com/photo-1517836357463-d25dfeac3438) images are encoded locally as WebP.

[Anton](anton.txt) and [Manrope](manrope.txt) are self-hosted under the SIL Open Font License. [Lenis](lenis-LICENSE.txt) is provided under the MIT License.
