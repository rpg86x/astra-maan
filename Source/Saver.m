#import <ScreenSaver/ScreenSaver.h>
#import "AstraView.h"
#import "AstraInfo.h"

@interface AstraLunarScreenSaver : ScreenSaverView
@end

@implementation AstraLunarScreenSaver {
    AstraLunarView *_scene;
    NSPanel *_sheet;
}
- (instancetype)initWithFrame:(NSRect)rect isPreview:(BOOL)preview {
    if ((self=[super initWithFrame:rect isPreview:preview])) {
        self.animationTimeInterval=1.;
        _scene=[[AstraLunarView alloc] initWithFrame:self.bounds];
        [self addSubview:_scene];
    }
    return self;
}
- (void)startAnimation { [super startAnimation]; [_scene startOrbit]; }
- (void)stopAnimation { [_scene stopOrbit]; [super stopAnimation]; }
- (void)animateOneFrame {}
- (BOOL)hasConfigureSheet { return YES; }

- (NSWindow *)configureSheet {
    if (_sheet) return _sheet;
    AstraInfo *info = [[AstraInfo alloc] initForScreenSaver:YES];
    _sheet = [[NSPanel alloc] initWithContentRect:info.bounds
        styleMask:NSWindowStyleMaskTitled backing:NSBackingStoreBuffered defer:NO];
    _sheet.title = @"Astra Maan";
    _sheet.appearance = info.appearance;
    _sheet.backgroundColor = [NSColor colorWithCGColor:info.layer.backgroundColor];
    _sheet.releasedWhenClosed = NO;
    _sheet.contentView = info;
    __weak NSPanel *weakSheet = _sheet;
    info.dismiss = ^{
        NSPanel *sheet = weakSheet;
        if (sheet.sheetParent) [sheet.sheetParent endSheet:sheet];
        else [sheet orderOut:nil];
    };
    return _sheet;
}
@end
