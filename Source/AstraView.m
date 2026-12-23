#import "AstraView.h"
#import <ImageIO/ImageIO.h>
#import <math.h>

static const double period = 2.4;
static const int samples = 240;

static id readArt(NSString *file) {
    NSURL *url = [[NSBundle bundleForClass:AstraLunarView.class] URLForResource:file withExtension:@"png"];
    if (!url) return nil;
    CGImageSourceRef src = CGImageSourceCreateWithURL((__bridge CFURLRef)url, NULL);
    if (!src) return nil;
    CGImageRef image = CGImageSourceCreateImageAtIndex(src, 0,
        (__bridge CFDictionaryRef)@{(__bridge NSString *)kCGImageSourceShouldCacheImmediately: @YES});
    CFRelease(src);
    return CFBridgingRelease(image);
}

@implementation AstraLunarView {
    CALayer *_stars, *_luna;
    BOOL _active;
    double _epoch;
    NSSize _canvas;
}

- (instancetype)initWithFrame:(NSRect)frame {
    if ((self = [super initWithFrame:frame])) {
        CALayer *root = CALayer.layer;
        root.backgroundColor = NSColor.blackColor.CGColor;
        root.masksToBounds = YES;
        self.layer = root;
        self.wantsLayer = YES;
        self.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
        _stars = CALayer.layer;
        _stars.contents = readArt(@"sky");
        _stars.contentsGravity = kCAGravityResizeAspectFill;
        _stars.minificationFilter = kCAFilterTrilinear;
        _luna = CALayer.layer;
        _luna.contents = readArt(@"moon");
        _luna.minificationFilter = kCAFilterTrilinear;
        [root addSublayer:_stars];
        [root addSublayer:_luna];
        [self arrange];
    }
    return self;
}

- (BOOL)isOpaque { return YES; }
- (BOOL)hasArtwork { return _stars.contents && _luna.contents; }

- (void)arrange {
    if (!_luna) return;
    CGFloat w = NSWidth(self.bounds), h = NSHeight(self.bounds);
    if (w < 1 || h < 1) return;
    _canvas = self.bounds.size;
    CGFloat u = MIN(h, w * 1.7);
    CGFloat baseline = h * 0.5125;
    CGFloat amplitude = u * 0.0125;
    [CATransaction begin];
    [CATransaction setDisableActions:YES];
    _stars.frame = self.bounds;
    _luna.bounds = CGRectMake(0, 0, u * 1.2, u * 1.2);
    _luna.position = CGPointMake(w/2.,baseline);
    if (_active) {
        CAKeyframeAnimation *orbit = [CAKeyframeAnimation animationWithKeyPath:@"position"];
        NSMutableArray *values = [NSMutableArray arrayWithCapacity:samples+1];
        for (int i=0; i<=samples; i++) {
            double theta = 2*M_PI*i/samples;
            CGPoint pos = CGPointMake(w/2.+0.5*amplitude*cos(theta),baseline-amplitude*sin(theta));
            [values addObject:[NSValue valueWithPoint:pos]];
        }
        orbit.values = values;
        orbit.calculationMode = kCAAnimationLinear;
        orbit.timingFunction = [CAMediaTimingFunction functionWithName:kCAMediaTimingFunctionLinear];
        orbit.duration = period;
        orbit.repeatCount = HUGE_VALF;
        orbit.beginTime = [_luna convertTime:_epoch fromLayer:nil];
        [_luna addAnimation:orbit forKey:@"orbit"];
    }
    [CATransaction commit];
}

- (void)layout {
    [super layout];
    if (!NSEqualSizes(self.bounds.size, _canvas)) [self arrange];
}

- (void)startOrbit {
    _active=YES;
    _epoch=CACurrentMediaTime();
    [self arrange];
}
- (void)stopOrbit {
    _active=NO;
    [_luna removeAnimationForKey:@"orbit"];
}
@end
