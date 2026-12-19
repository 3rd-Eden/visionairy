# Writing tests in this project

We exercise the public API through real dependencies. A dependency changing its return shape should break our tests when our code depends on that shape. We never mock dependencies. Cover the accepted arguments and returned structure. Check related outcomes together when they share setup. Tests run asynchronously, can run concurrently, and work in any order.
