#import "AppDelegate.h"

#import <React/RCTBundleURLProvider.h>
#import <Firebase.h>

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  if ([FIRApp defaultApp] == nil) {
    FIROptions *options = [[FIROptions alloc] initWithGoogleAppID:@"1:148958551131:ios:5507be3fe63f80851eb37e"
                                                     GCMSenderID:@"148958551131"];
    options.APIKey = @"AIzaSyA_TbHaEYZlE0trrntT3wjizmw6N3xqi-w";
    options.projectID = @"fitwithme-3e2d9";
    options.bundleID = @"com.fitwithme";
    options.storageBucket = @"fitwithme-3e2d9.firebasestorage.app";
    [FIRApp configureWithOptions:options];
  }

  self.moduleName = @"CallKeepWorkingApp";
  // You can add your custom initial props in the dictionary below.
  // They will be passed down to the ViewController used by React Native.
  self.initialProps = @{};

  return [super application:application didFinishLaunchingWithOptions:launchOptions];
}

- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
  return [self getBundleURL];
}

- (NSURL *)getBundleURL
{
#if DEBUG
  return [[RCTBundleURLProvider sharedSettings] jsBundleURLForBundleRoot:@"index"];
#else
  return [[NSBundle mainBundle] URLForResource:@"main" withExtension:@"jsbundle"];
#endif
}

@end
