#import <Cocoa/Cocoa.h>

/// The language selection lasts for the lifetime of this view.
@interface AstraInfo : NSView
+ (BOOL)prefersDutch;
- (instancetype)initForScreenSaver:(BOOL)saver;
@property (nonatomic, copy) void (^dismiss)(void);
@end
