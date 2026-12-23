#import <Cocoa/Cocoa.h>
#import <QuartzCore/QuartzCore.h>

@interface AstraLunarView : NSView
- (void)startOrbit;
- (void)stopOrbit;
- (BOOL)hasArtwork;
@end
