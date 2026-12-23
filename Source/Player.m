#import "AstraView.h"
#import "AstraInfo.h"

@interface AstraWindow : NSWindow
@end
@implementation AstraWindow
- (BOOL)canBecomeKeyWindow { return YES; }
- (BOOL)canBecomeMainWindow { return YES; }
@end

@interface AstraPlayer : NSObject <NSApplicationDelegate>
@property (strong) AstraWindow *window;
@property (strong) AstraLunarView *scene;
@property (strong) id eventMonitor;
@property (strong) NSButton *infoButton;
@property (strong) AstraInfo *info;
@property (strong) NSTimer *hideTimer;
@end

@implementation AstraPlayer
- (void)showButtonFor:(NSTimeInterval)seconds {
    if (!self.info.hidden) return;
    [self.hideTimer invalidate];
    self.infoButton.hidden = NO;
    self.infoButton.alphaValue = 1;
    __weak AstraPlayer *weakSelf = self;
    self.hideTimer = [NSTimer scheduledTimerWithTimeInterval:seconds repeats:NO block:^(NSTimer *timer) {
        AstraPlayer *player = weakSelf;
        if (!player || !player.info.hidden || player.hideTimer != timer) return;
        [NSAnimationContext runAnimationGroup:^(NSAnimationContext *ctx) {
            ctx.duration = .35;
            player.infoButton.animator.alphaValue = 0;
        } completionHandler:^{
            if (player.hideTimer == timer) player.infoButton.hidden = YES;
        }];
        [NSCursor setHiddenUntilMouseMoves:YES];
    }];
}

- (void)toggleInfo:(id)sender {
    [self.hideTimer invalidate];
    self.hideTimer = nil;
    self.infoButton.hidden = YES;
    self.info.hidden = !self.info.hidden;
    if (self.info.hidden) [self.window makeFirstResponder:self.window];
    [NSCursor setHiddenUntilMouseMoves:self.info.hidden];
}

- (void)addControls {
    NSView *root = self.window.contentView;
    self.info = [[AstraInfo alloc] initForScreenSaver:NO];
    self.info.hidden = YES;
    self.info.autoresizingMask = NSViewMinXMargin | NSViewMinYMargin | NSViewMaxYMargin;
    __weak AstraPlayer *weakSelf = self;
    self.info.dismiss = ^{ [weakSelf toggleInfo:nil]; };
    [root addSubview:self.info];

    self.infoButton = [NSButton buttonWithTitle:@"  Info   ·   I"
        image:[NSImage imageWithSystemSymbolName:@"info.circle" accessibilityDescription:nil]
        target:self action:@selector(toggleInfo:)];
    self.infoButton.frame = NSMakeRect(NSWidth(root.bounds)-134, 24, 110, 36);
    self.infoButton.autoresizingMask = NSViewMinXMargin | NSViewMaxYMargin;
    self.infoButton.wantsLayer = YES;
    self.infoButton.bordered = NO;
    self.infoButton.imagePosition = NSImageLeading;
    self.infoButton.font = [NSFont systemFontOfSize:13 weight:NSFontWeightMedium];
    self.infoButton.contentTintColor = [NSColor colorWithSRGBRed:.9 green:.94 blue:1 alpha:1];
    self.infoButton.layer.backgroundColor = [NSColor colorWithSRGBRed:.05 green:.08 blue:.15 alpha:.92].CGColor;
    self.infoButton.layer.borderWidth = 1;
    self.infoButton.layer.borderColor = [NSColor colorWithCalibratedWhite:.84 alpha:.32].CGColor;
    self.infoButton.layer.cornerRadius = 18;
    [self.infoButton setAccessibilityLabel:[AstraInfo prefersDutch] ? @"Informatie" : @"Information"];
    [root addSubview:self.infoButton];
    [self positionInfo];
}

- (void)positionInfo {
    NSRect b = self.window.contentView.bounds;
    NSSize size = self.info.frame.size;
    CGFloat x = NSWidth(b) >= 960 ? NSWidth(b)-size.width-24 : (NSWidth(b)-size.width)/2;
    [self.info setFrameOrigin:NSMakePoint(floor(x), floor((NSHeight(b)-size.height)/2))];
}

- (NSEvent *)handleEvent:(NSEvent *)event {
    if (event.type == NSEventTypeMouseMoved) {
        [self showButtonFor:3.5];
        return event;
    }
    BOOL key = event.type == NSEventTypeKeyDown;
    BOOL cmd = event.modifierFlags & NSEventModifierFlagCommand;
    NSString *ch = key ? event.charactersIgnoringModifiers.lowercaseString : nil;
    BOOL quit = cmd && [ch isEqualToString:@"q"];
    if (!cmd && [ch isEqualToString:@"i"]) {
        if (!event.isARepeat) [self toggleInfo:nil];
        return nil;
    }
    if (!quit && !self.info.hidden) {
        if ((key && (event.keyCode==53 || event.keyCode==36 || event.keyCode==76)) ||
            (!key && !NSPointInRect(event.locationInWindow,self.info.frame))) {
            [self toggleInfo:nil];
            return nil;
        }
        if (cmd && [ch isEqualToString:@"c"]) {
            [NSApp sendAction:@selector(copy:) to:nil from:self];
            return nil;
        }
        return event;
    }
    if (!key && !self.infoButton.hidden && NSPointInRect(event.locationInWindow,self.infoButton.frame)) {
        return event;
    }
    if (!key || event.keyCode==53 || event.keyCode==49 || quit) {
        dispatch_async(dispatch_get_main_queue(),^{ [NSApp terminate:nil]; });
        return nil;
    }
    return event;
}

- (void)applicationDidFinishLaunching:(NSNotification *)note {
    NSScreen *screen = NSScreen.mainScreen ?: NSScreen.screens.firstObject;
    if (!screen) { [NSApp terminate:nil]; return; }
    self.window = [[AstraWindow alloc] initWithContentRect:screen.frame
               styleMask:NSWindowStyleMaskBorderless backing:NSBackingStoreBuffered defer:NO];
    self.window.backgroundColor = NSColor.blackColor;
    self.window.opaque=YES;
    self.window.hasShadow=NO;
    self.window.releasedWhenClosed=NO;
    self.window.collectionBehavior = NSWindowCollectionBehaviorMoveToActiveSpace | NSWindowCollectionBehaviorFullScreenAuxiliary;
    self.window.title=@"Astra Maan";
    self.window.animationBehavior = NSWindowAnimationBehaviorNone;
    self.window.acceptsMouseMovedEvents = YES;
    self.window.appearance = [NSAppearance appearanceNamed:NSAppearanceNameDarkAqua];
    self.window.contentView.wantsLayer = YES;
    self.scene = [[AstraLunarView alloc] initWithFrame:self.window.contentView.bounds];
    if (!self.scene.hasArtwork) {
        BOOL nl = [AstraInfo prefersDutch];
        NSAlert *alert = [[NSAlert alloc] init];
        alert.messageText = nl ? @"Astra Maan kan de beelden niet laden." : @"Astra Maan could not load its artwork.";
        alert.informativeText = nl ? @"Open de volledige app en laat de onderdelen van de app bij elkaar."
                                   : @"Open the complete app and keep its contents together.";
        [alert runModal];
        [NSApp terminate:nil];
        return;
    }
    [self.window.contentView addSubview:self.scene];
    [self addControls];
    [NSApp setPresentationOptions:NSApplicationPresentationHideDock | NSApplicationPresentationHideMenuBar];
    [NSApp activateIgnoringOtherApps:YES];
    [self.window setFrame:screen.frame display:NO];
    [self.window makeKeyAndOrderFront:nil];
    [NSCursor setHiddenUntilMouseMoves:YES];
    [self.scene startOrbit];
    [self showButtonFor:5];
    __weak AstraPlayer *weakSelf = self;
    self.eventMonitor=[NSEvent addLocalMonitorForEventsMatchingMask:(NSEventMaskKeyDown | NSEventMaskMouseMoved |
                NSEventMaskLeftMouseDown | NSEventMaskRightMouseDown | NSEventMaskOtherMouseDown)
                handler:^NSEvent *(NSEvent *e) {
        return [weakSelf handleEvent:e];
    }];
}
- (void)applicationDidChangeScreenParameters:(NSNotification *)n {
    NSScreen *screen = self.window.screen ?: NSScreen.mainScreen;
    if (screen) {
        [self.window setFrame:screen.frame display:YES];
        [self positionInfo];
    }
}
- (void)applicationDidResignActive:(NSNotification *)n {
    if (self.window.isVisible) [NSApp terminate:nil];
}
- (void)applicationWillTerminate:(NSNotification *)n {
    [self.hideTimer invalidate];
    [self.scene stopOrbit];
    if (self.eventMonitor) [NSEvent removeMonitor:self.eventMonitor];
    [NSCursor setHiddenUntilMouseMoves:NO];
    [NSApp setPresentationOptions:NSApplicationPresentationDefault];
}
@end

static int test(void) {
    AstraLunarView *v=[[AstraLunarView alloc] initWithFrame:NSMakeRect(0,0,1440,900)];
    if (!v.hasArtwork) return 2;
    [v startOrbit];
    for (NSValue *val in @[[NSValue valueWithSize:NSMakeSize(1440,900)], [NSValue valueWithSize:NSMakeSize(3840,2160)], [NSValue valueWithSize:NSMakeSize(600,1024)], [NSValue valueWithSize:NSMakeSize(480,320)]]) {
        [v setFrameSize:val.sizeValue];
        [v layout];
        CALayer *l = v.layer.sublayers.lastObject;
        CAKeyframeAnimation *a = (CAKeyframeAnimation *)[l animationForKey:@"orbit"];
        if (!a || a.values.count!=241 || a.duration!=2.4 || a.repeatCount<100000 || fabs([a.values.firstObject pointValue].y-[a.values.lastObject pointValue].y)>0.0001 || fabs([a.values.firstObject pointValue].x-[a.values.lastObject pointValue].x)>0.0001) return 3;
        printf("Viewport %.0fx%.0f; side %.1f; baseline %.1f; amplitude %.2f; duration %.2fs\n",
               NSWidth(v.bounds),NSHeight(v.bounds),l.bounds.size.width,l.position.y,
               l.position.y - [a.values[60] pointValue].y,a.duration);
    }
    [v stopOrbit];
    return v.layer.sublayers.lastObject.animationKeys.count?4:0;
}

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        if (argc==2 && !strcmp(argv[1],"--check")) return test();
        NSApplication *app = [NSApplication sharedApplication];
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        __attribute__((objc_precise_lifetime)) AstraPlayer *delegate=[[AstraPlayer alloc] init];
        app.delegate=delegate;
        [app run];
    }
    return 0;
}
