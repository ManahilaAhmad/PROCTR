# Question 1: Independent implementation using recursion
def recursive_sum(nums):
    if not nums:
        return 0
    return nums[0] + recursive_sum(nums[1:])

print(recursive_sum([10, 20, 30]))
