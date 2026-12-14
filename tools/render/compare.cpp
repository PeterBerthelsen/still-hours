// WebAssembly entry points. Only the seed, scene and ordered color roles vary.
#include "original/prints.cpp"
#include "fields/fields.cpp"

static unsigned char pixels[2560 * 1600 * 3];
static uint32_t swatches[9];

extern "C" uint32_t* prepare() {
    for (int i = 0; i < 512; ++i)
        for (int j = 0; j < 512; ++j)
            grid[i][j] = rnd(i + j * 512) * 2 - 1;
    return swatches;
}

extern "C" unsigned char* render(int scene, int width, int seed, int flags, int count) {
    if (scene < 0 || scene > 8 || width < 16 || width > 2560 ||
        width % 16 != 0 || count < 2 || count > 9) return nullptr;

    V ink[9];
    for (int i = 0; i < count; ++i) {
        uint32_t hex = swatches[i];
        ink[i]=V{float(hex >> 16), float((hex >> 8) & 255), float(hex & 255)};
    }
    Inks colors{ink, unsigned(count)};
    if (scene < 3) {
        Job job{seed, flags & 1, flags & 2, flags & 4, colors};
        job.paint(scene, width, pixels);
    } else {
        Palette palette{unsigned(seed), colors};
        palette.paint(scene - 3, width, pixels);
    }
    return pixels;
}
