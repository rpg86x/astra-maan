#import <ScreenSaver/ScreenSaver.h>
#import <QuartzCore/QuartzCore.h>
#import "../Source/AstraInfo.h"

static void checkPanel(NSView *panel, BOOL saver, BOOL expectDutch) {
    NSSegmentedControl *language=nil;
    NSButton *support=nil, *close=nil;
    NSTextField *link=nil;
    for (NSView *child in panel.subviews) {
        if ([child isKindOfClass:NSSegmentedControl.class]) language=(NSSegmentedControl *)child;
        if ([child isKindOfClass:NSButton.class]) {
            NSButton *b=(NSButton *)child;
            if ([b.title containsString:@"Gumroad"]) support=b;
            if ([b.title isEqual:@"Sluit"] || [b.title isEqual:@"Close"]) close=b;
        }
        if ([child isKindOfClass:NSTextField.class] && [[(NSTextField *)child stringValue] hasPrefix:@"https://"])
            link=(NSTextField*)child;
    }
    assert(language && support && close && link);
    assert([link.stringValue isEqual:@"https://urbantechmonk.gumroad.com/coffee"]);
    assert([link.stringValue isEqual:support.toolTip]);
    assert(language.selectedSegment==(expectDutch ? 0 : 1));
    for (int i=0;i<2;++i) {
        language.selectedSegment=i;
        [language sendAction:language.action to:language.target];
        assert([support.title isEqual:(i ? @"Optional donation on Gumroad" : @"Vrijwillig doneren via Gumroad")]);
        assert([close.title isEqual:(i ? @"Close" : @"Sluit")]);
        [panel layoutSubtreeIfNeeded];
        NSBitmapImageRep *image=[panel bitmapImageRepForCachingDisplayInRect:panel.bounds];
        [panel cacheDisplayInRect:panel.bounds toBitmapImageRep:image];
        NSString *file=[NSString stringWithFormat:@"build/%@-%@.png",saver?@"saver":@"app",i?@"en":@"nl"];
        assert([[image representationUsingType:NSBitmapImageFileTypePNG properties:@{}] writeToFile:file atomically:YES]);
    }
    [close sendAction:close.action to:close.target];
}

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        if (argc<3) return 1;
        [NSApplication sharedApplication];
        [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
        NSBundle *bundle=[NSBundle bundleWithURL:[NSURL fileURLWithPath:@(argv[1])]];
        Class principal=bundle.principalClass;
        assert([principal isSubclassOfClass:ScreenSaverView.class]);
        BOOL dutch=!strcmp(argv[2],"nl");
        for (int p=0; p<2; ++p) {
            ScreenSaverView *v=[[principal alloc] initWithFrame:NSMakeRect(0,0,p?360:1200,p?220:750) isPreview:p];
            assert(v && v.hasConfigureSheet);
            [v startAnimation];
            [v animateOneFrame];
            CALayer *root=v.subviews.firstObject.layer;
            CALayer *moon=root.sublayers.lastObject;
            CAAnimation *a=[moon animationForKey:@"orbit"];
            assert(root.sublayers.firstObject.contents && moon.contents && a && a.duration==2.4);
            [v stopAnimation];
            assert(![moon animationForKey:@"orbit"]);
            checkPanel(v.configureSheet.contentView,YES,dutch);
        }
        Class info=[bundle classNamed:@"AstraInfo"];
        AstraInfo *panel=[[info alloc] initForScreenSaver:NO];
        NSWindow *window=[[NSWindow alloc] initWithContentRect:panel.bounds styleMask:NSWindowStyleMaskBorderless backing:NSBackingStoreBuffered defer:NO];
        window.contentView=panel;
        __block BOOL dismissed=NO;
        panel.dismiss=^{dismissed=YES;};
        checkPanel(panel,NO,dutch);
        assert(dismissed);
        printf("PASS %s, NL / EN, Gumroad URL, 2.4 s, full and preview\n",argv[2]);
    }
}
