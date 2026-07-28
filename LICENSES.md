# Licenses and Media Terms

This document collects the standard license families and media-use terms relevant to the reviewed ORBITAL BLOOM snapshot. It is not legal advice.

The original ORBITAL BLOOM source code and original project artwork do not receive a new public licence merely because third-party licences are reproduced here. Unless the repository owner adds an explicit project-level `LICENSE`, rights in original material remain reserved under applicable law.

## MIT License

The following standard text applies to dependencies identified as MIT in `THIRD_PARTY_NOTICES.md`; package-specific copyright lines are listed there and in each installed package.

> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the “Software”), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

## ISC License

Lucide is distributed under ISC, with some Feather-derived icons under MIT. The installed `node_modules/lucide-react/LICENSE` file identifies the affected icon list.

> Permission to use, copy, modify, and/or distribute this software for any
> purpose with or without fee is hereby granted, provided that the above
> copyright notice and this permission notice appear in all copies.
>
> THE SOFTWARE IS PROVIDED “AS IS” AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
> REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
> AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
> INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
> LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
> OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
> PERFORMANCE OF THIS SOFTWARE.

## SIL Open Font License 1.1

Sora and IBM Plex Mono are locally bundled through Fontsource and distributed under the SIL Open Font License, Version 1.1.

- Sora: Copyright 2019 The Sora Project Authors (https://github.com/sora-xor/sora-font).
- IBM Plex Mono: Copyright 2017 IBM Corp. All rights reserved. Face-specific copyright notices are retained in the installed package.

Any Reserved Font Names are those declared in the font packages’ own metadata/OFL files.

### Preamble

The goals of the Open Font License (OFL) are to stimulate worldwide development of collaborative font projects, to support font creation efforts of academic and linguistic communities, and to provide a free and open framework in which fonts may be shared and improved in partnership with others.

The OFL allows the licensed fonts to be used, studied, modified and redistributed freely as long as they are not sold by themselves. The fonts, including derivative works, can be bundled, embedded, redistributed and/or sold with software provided that reserved names are not used by derivative works. The fonts and derivatives, however, cannot be released under any other type of licence. The requirement for fonts to remain under this licence does not apply to any document created using the fonts or their derivatives.

### Definitions

“Font Software” refers to the set of files released by the Copyright Holder(s) under this licence and clearly marked as such. This may include source files, build scripts and documentation.

“Reserved Font Name” refers to any names specified as such after the copyright statement(s).

“Original Version” refers to the collection of Font Software components as distributed by the Copyright Holder(s).

“Modified Version” refers to any derivative made by adding to, deleting, or substituting—in part or in whole—any of the components of the Original Version, by changing formats or by porting the Font Software to a new environment.

“Author” refers to any designer, engineer, programmer, technical writer or other person who contributed to the Font Software.

### Permission and conditions

Permission is hereby granted, free of charge, to any person obtaining a copy of the Font Software, to use, study, copy, merge, embed, modify, redistribute and sell modified and unmodified copies of the Font Software, subject to the following conditions:

1. Neither the Font Software nor any of its individual components, in Original or Modified Versions, may be sold by itself.
2. Original or Modified Versions of the Font Software may be bundled, redistributed and/or sold with any software, provided that each copy contains the copyright notice and this licence. These can be included either as stand-alone text files, human-readable headers or in the appropriate machine-readable metadata fields within text or binary files as long as those fields can be easily viewed by the user.
3. No Modified Version of the Font Software may use the Reserved Font Name(s) unless explicit written permission is granted by the corresponding Copyright Holder. This restriction applies only to the primary font name as presented to users.
4. The name(s) of the Copyright Holder(s) or Author(s) of the Font Software shall not be used to promote, endorse or advertise any Modified Version, except to acknowledge contributions or with explicit written permission.
5. The Font Software, modified or unmodified, in part or in whole, must be distributed entirely under this licence and must not be distributed under any other licence. The requirement for fonts to remain under this licence does not apply to any document created using the Font Software.

### Termination

This licence becomes null and void if any of the above conditions are not met.

### Disclaimer

THE FONT SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK OR OTHER RIGHT. IN NO EVENT SHALL THE COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.

## Apache License 2.0

Playwright and TypeScript are identified as Apache-2.0. The complete, canonical licence text is available at:

- https://www.apache.org/licenses/LICENSE-2.0
- `node_modules/@playwright/test/LICENSE`
- the TypeScript package licence file installed under `node_modules/typescript/`

Distributions must preserve the applicable copyright, patent, attribution, licence, and NOTICE requirements of Apache 2.0. If this repository is packaged without `node_modules`, retain this document and any package-specific NOTICE files that are present.

## NASA images and media

NASA’s current [Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) are the controlling guidance for the Earth media listed in `ASSET_INVENTORY.md`.

In summary, NASA states that its images/media and texture-map content are generally not subject to copyright in the United States and may be used for educational or informational purposes, including computer graphical simulations and web pages. NASA asks to be acknowledged as the source; use must be factual and must not imply endorsement. NASA pages can include identified third-party copyrighted material, for which NASA cannot grant downstream rights.

NASA insignia, logotype, seal, identifiers, and imagery/likeness issues can have separate restrictions. No NASA mark is included in ORBITAL BLOOM.

Credits retained by this project:

- NASA Goddard Space Flight Center. Blue Marble image by Reto Stöckli; enhancements by Robert Simmon.
- Black Marble: NASA Earth Observatory images by Joshua Stevens, using Suomi NPP VIIRS data from Miguel Román, NASA Goddard Space Flight Center.

ORBITAL BLOOM is independent; NASA has not reviewed or endorsed it.

## Verification

Before a public distribution:

1. run `npm install` from the committed lockfile;
2. review direct and transitive `license` fields;
3. preserve package `LICENSE*`, `COPYING*`, and `NOTICE*` files required by the selected distribution format;
4. confirm Earth source pages do not mark the selected files as third-party copyrighted;
5. recheck NASA guidance if use changes from informational/educational presentation;
6. update this inventory when dependency versions, fonts, media, or source URLs change.
