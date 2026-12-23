#import "AstraInfo.h"
#import <QuartzCore/QuartzCore.h>

static NSString *const supportURL = @"https://urbantechmonk.gumroad.com/coffee";

static NSColor *moonlight(CGFloat alpha) {
    return [NSColor colorWithSRGBRed:.80 green:.89 blue:1.0 alpha:alpha];
}

@implementation AstraInfo {
    BOOL _saver;
    NSSegmentedControl *_language;
    NSTextField *_subtitle, *_instructions, *_link;
    NSButton *_support, *_close;
}

+ (BOOL)prefersDutch {
    NSArray *choices = [NSBundle preferredLocalizationsFromArray:@[@"en", @"nl"]
                                               forPreferences:NSLocale.preferredLanguages];
    return [choices.firstObject isEqualToString:@"nl"];
}

- (BOOL)isFlipped { return YES; }

- (NSTextField *)label:(NSString *)text frame:(NSRect)frame size:(CGFloat)size {
    NSTextField *field = [NSTextField wrappingLabelWithString:text];
    field.frame = frame;
    field.font = [NSFont systemFontOfSize:size];
    field.textColor = moonlight(.95);
    [self addSubview:field];
    return field;
}

- (instancetype)initForScreenSaver:(BOOL)saver {
    self = [super initWithFrame:NSMakeRect(0, 0, 384, 288)];
    if (!self) return nil;
    _saver = saver;
    self.appearance = [NSAppearance appearanceNamed:NSAppearanceNameDarkAqua];
    self.wantsLayer = YES;
    self.layer.backgroundColor = [NSColor colorWithSRGBRed:.05 green:.08 blue:.15 alpha:.98].CGColor;
    self.layer.cornerRadius = 21;
    self.layer.cornerCurve = kCACornerCurveContinuous;
    self.layer.borderColor = moonlight(.25).CGColor;
    self.layer.borderWidth = 1;

    NSTextField *title = [self label:@"Astra Maan" frame:NSMakeRect(22, 18, 220, 32) size:22];
    title.font = [NSFont fontWithName:@"Georgia" size:23] ?: [NSFont systemFontOfSize:22];
    title.textColor = NSColor.whiteColor;
    _language = [NSSegmentedControl segmentedControlWithLabels:@[@"NL", @"EN"]
        trackingMode:NSSegmentSwitchTrackingSelectOne target:self action:@selector(updateLanguage:)];
    _language.frame = NSMakeRect(263, 18, 101, 28);
    _language.segmentStyle = NSSegmentStyleRounded;
    _language.segmentDistribution = NSSegmentDistributionFillEqually;
    _language.selectedSegment = [AstraInfo prefersDutch] ? 0 : 1;
    [_language setToolTip:@"Nederlands" forSegment:0];
    [_language setToolTip:@"English" forSegment:1];
    [self addSubview:_language];

    _subtitle = [self label:@"" frame:NSMakeRect(22, 54, 342, 22) size:12];
    _subtitle.textColor = moonlight(.8);
    _instructions = [self label:@"" frame:NSMakeRect(22, 92, 340, 50) size:14];

    NSView *line = [[NSView alloc] initWithFrame:NSMakeRect(23, 145, 338, 1)];
    line.wantsLayer = YES;
    line.layer.backgroundColor = moonlight(.2).CGColor;
    [self addSubview:line];
    _support = [NSButton buttonWithTitle:@"" target:self action:@selector(openSupport:)];
    _support.frame = NSMakeRect(18, 160, 348, 32);
    _support.image = [NSImage imageWithSystemSymbolName:@"cup.and.saucer" accessibilityDescription:nil];
    _support.imagePosition = NSImageLeading;
    _support.toolTip = supportURL;
    [self addSubview:_support];
    _link = [self label:supportURL frame:NSMakeRect(20, 198, 344, 20) size:12];
    _link.textColor = moonlight(.85);
    _link.selectable = YES;
    _link.alignment = NSTextAlignmentCenter;
    _close = [NSButton buttonWithTitle:@"" target:self action:@selector(closePanel:)];
    _close.keyEquivalent = @"\r";
    _close.frame = NSMakeRect(252, 235, 113, 34);
    [self addSubview:_close];

    [self updateLanguage:_language];
    return self;
}

- (void)updateLanguage:(id)sender {
    BOOL nl = _language.selectedSegment == 0;
    [_language setAccessibilityLabel:nl ? @"Taal" : @"Language"];
    _subtitle.stringValue = nl ? @"Versie 1.0    ·    Volle maan    ·    Lus van 2,4 s"
                               : @"Version 1.0    ·    Full moon    ·    2.4 s loop";
    if (_saver) {
        _instructions.stringValue = nl
            ? @"De schermbeveiliging werkt offline.\nBeweeg de muis om terug te keren naar je Mac."
            : @"This screen saver works offline.\nMove the mouse to return to your Mac.";
    } else {
        _instructions.stringValue = nl
            ? @"Druk op I om dit venster te openen of te sluiten.\nKlik op de animatie of druk op Esc om te stoppen."
            : @"Press I to open or close this panel.\nClick the animation or press Esc to quit.";
    }
    _support.title = nl ? @"Vrijwillig doneren via Gumroad" : @"Optional donation on Gumroad";
    _close.title = nl ? @"Sluit" : @"Close";
}

- (void)openSupport:(id)sender {
    // The animation never initiates a network request. A screen saver may
    // open the browser only from its visible configuration sheet.
    if (sender != _support || !self.window.isVisible || (_saver && !self.window.sheetParent)) return;
    if (![NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:supportURL]]) {
        [_link selectText:nil];
        NSBeep();
    }
}

- (void)closePanel:(id)sender {
    if (self.dismiss) self.dismiss();
}

- (void)cancelOperation:(id)sender {
    [self closePanel:sender];
}
@end
